import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { perform } from "@plylang/effect"
import { page } from "../dist/Route.js"
import { application, withMiddleware } from "../dist/Route/App.js"
import { etag } from "../dist/Middleware.js"
import {
  liveRoute,
  liveUrl,
  broadcast,
  invalidateFragment,
  liveEvent,
  withEventType,
  withEventId,
} from "../dist/Live.js"
import {
  sseChannel,
  withHeartbeat,
  withReplay,
  sseRoute,
  publishSse,
  sendInvalidate,
} from "../dist/Live/Sse.js"
import { line, withRunning, socketOpen, liveContext } from "./helpers.mjs"

async function waitFrames(messages, count) {
  const start = Date.now()
  while (messages.length < count) {
    if (Date.now() - start > 2000) throw new Error(`saw ${JSON.stringify(messages)}`)
    await new Promise((resolve) => setTimeout(resolve, 15))
  }
}

async function takeline(res, ready, ms) {
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let text = ""
  let timer
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`saw ${JSON.stringify(text)}`)), ms)
  })
  try {
    while (!ready(text)) {
      const next = await Promise.race([reader.read(), expired])
      if (next.done) break
      text += decoder.decode(next.value, { stream: true })
    }
  } finally {
    clearTimeout(timer)
    await reader.cancel().catch(() => {})
  }
  return text
}

async function takeFor(res, ms) {
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let text = ""
  let stop
  const done = new Promise((resolve) => {
    stop = setTimeout(resolve, ms)
  })
  try {
    while (true) {
      const next = await Promise.race([
        reader.read().then((value) => ({ kind: "read", value })),
        done.then(() => ({ kind: "stop" })),
      ])
      if (next.kind === "stop") break
      if (next.value.done) break
      text += decoder.decode(next.value.value, { stream: true })
    }
  } finally {
    clearTimeout(stop)
    await reader.cancel().catch(() => {})
  }
  return text
}

describe("live WebSocket and SSE channels", () => {
  it("emits kit-live meta tag if and only if liveRoute is mounted", async () => {
    const plainApp = application([page("/", () => line("plain-home"))])
    await withRunning(plainApp, async (base) => {
      const res = await fetch(`${base}/`)
      assert.equal(res.status, 200)
      assert.doesNotMatch(await res.text(), /name="kit-live"/)
    })

    const liveApp = application([page("/", () => line("live-home")), liveRoute()])
    await withRunning(liveApp, async (base) => {
      const res = await fetch(`${base}/`)
      assert.equal(res.status, 200)
      assert.match(await res.text(), /<meta(?=[^>]*\bname="kit-live")(?=[^>]*\bcontent="1")[^>]*>/)
    })
  })

  it("upgrades /live WebSockets, rejects non-upgrades with 426, and broadcasts announce and stale frames", async () => {
    const liveApp = application([page("/", () => line("live-home")), liveRoute()])

    await withRunning(liveApp, async (liveBase, livePort) => {
      const ctx = liveContext(`${liveBase}/`)
      let liveSocket
      try {
        assert.equal(liveUrl(`${liveBase}/notes/hello?x=1`), `ws://127.0.0.1:${livePort}/live`)
        assert.equal(liveUrl("https://kit.example/a"), "wss://kit.example/live")

        const ordinary = await fetch(`${liveBase}/live`)
        assert.equal(ordinary.status, 426)
        assert.equal(ordinary.headers.get("upgrade"), "websocket")

        perform(broadcast(ctx, liveEvent("early")))
        const messages = []
        liveSocket = await socketOpen(liveUrl(`${liveBase}/`), (event) => {
          messages.push(JSON.parse(String(event.data)))
        })
        await new Promise((resolve) => setTimeout(resolve, 80))
        assert.deepEqual(messages, [])

        perform(broadcast(ctx, withEventType(liveEvent("late"), "price")))
        perform(invalidateFragment(ctx, "notes"))
        await waitFrames(messages, 2)
        assert.deepEqual(messages, [
          { data: "late", event: "price" },
          { data: "notes", event: "kit-part" },
        ])
      } finally {
        if (liveSocket) liveSocket.close()
      }
    })
  })

  it("streams SSE channels with sendFrame, staleFrame, last-event-id replay, and paced heartbeats", async () => {
    const seen = []
    const missed = (since) => {
      const after = since.$$tag === "Just" ? String(since.value) : ""
      return seen.filter((one) => one.id.$$tag === "Just" && String(one.id.value) > after)
    }
    const updates = withReplay(withHeartbeat(sseChannel("/updates"), 40), missed)
    const quiet = sseChannel("/quiet")
    const channelApp = withMiddleware(
      application([sseRoute(updates), sseRoute(quiet), liveRoute()]),
      [etag()],
    )

    await withRunning(channelApp, async (base) => {
      const head = await fetch(`${base}/updates`, { method: "HEAD" })
      assert.equal(head.status, 200)
      assert.equal(await head.text(), "")

      const post = await fetch(`${base}/updates`, { method: "POST" })
      assert.equal(post.status, 405)

      const ordinary = await fetch(`${base}/live`)
      assert.equal(ordinary.status, 426)
      assert.equal(ordinary.headers.get("upgrade"), "websocket")

      const res = await fetch(`${base}/updates`)
      assert.equal(res.status, 200)
      assert.equal(res.headers.get("content-type"), "text/event-stream; charset=utf-8")
      assert.equal(res.headers.get("cache-control"), "no-cache, no-transform")
      assert.equal(res.headers.get("x-accel-buffering"), "no")
      assert.equal(res.headers.get("etag"), null)

      const one = withEventId(withEventType(liveEvent("one"), "note"), "1")
      const two = withEventId(withEventType(liveEvent("two"), "note"), "2")
      seen.push(one, two)
      perform(publishSse(updates, one))
      perform(publishSse(updates, two))
      perform(sendInvalidate(updates, "note"))
      const text = await takeline(
        res,
        (body) => body.includes("id: 2") && body.includes("kit-part"),
        2000,
      )
      assert.match(text, /event: note\nid: 1\ndata: one/)
      assert.match(text, /event: note\nid: 2\ndata: two/)
      assert.match(text, /event: kit-part\ndata: note/)

      const again = await fetch(`${base}/updates`, { headers: { "last-event-id": "1" } })
      assert.equal(again.status, 200)
      assert.equal(again.headers.get("etag"), null)
      const replay = await takeline(again, (body) => body.includes("id: 2"), 2000)
      assert.match(replay, /id: 2\ndata: two/)
      assert.equal(replay.includes("id: 1"), false)

      const ping = await takeFor(await fetch(`${base}/updates`), 300)
      assert.match(ping, /: ping/)
      const silent = await takeFor(await fetch(`${base}/quiet`), 220)
      assert.equal(silent.includes(": ping"), false)
    })
  })
})
