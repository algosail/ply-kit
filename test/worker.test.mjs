import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync, realpathSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { perform } from "@plylang/effect"
import { pageWith, staticRoute, endpoint, methodHandler, Respond } from "../dist/Route.js"
import { application, withMiddleware } from "../dist/Route/App.js"
import { sseChannel, sseRoute, publishSse, withHeartbeat } from "../dist/Live/Sse.js"
import { liveRoute } from "../dist/Live.js"
import { liveEvent } from "../dist/Live/Event.js"
import { text, errorResponse } from "../dist/Http/Response.js"
import { shortCircuit, whenContext } from "../dist/Middleware.js"
import { okResult } from "../dist/Route/LoadResult.js"
import { worker } from "../dist/Host/Worker.js"
import { emptyManifest, withPrerenderedPages } from "../dist/Static/Manifest.js"
import { requestOf } from "../dist/Http/Request.js"
import { contextOf, reqHeader } from "../dist/Http/Context.js"
import { KitLive } from "../foreign/Live/KitLive.js"
import { strMap, line, taskOf } from "./helpers.mjs"

const here = dirname(fileURLToPath(import.meta.url))

function exportFile(exports, sub) {
  if (exports == null) return null
  const value = exports[sub]
  if (typeof value === "string") return value
  if (value && typeof value.import === "string") return value.import
  return null
}

function packageFile(fromFile, spec) {
  const scoped = spec.startsWith("@")
  const cut = scoped ? spec.indexOf("/", spec.indexOf("/") + 1) : spec.indexOf("/")
  const name = cut === -1 ? spec : spec.slice(0, cut)
  const sub = cut === -1 ? "." : `./${spec.slice(cut + 1)}`
  let dir = dirname(fromFile)
  while (true) {
    const pkgPath = resolve(dir, "node_modules", name, "package.json")
    if (existsSync(pkgPath)) {
      const target = exportFile(JSON.parse(readFileSync(pkgPath, "utf8")).exports, sub)
      if (target == null) return null
      return resolve(dirname(pkgPath), target)
    }
    const parent = dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

function collectNodeBuiltins(entryFile) {
  const nodeBuiltins = new Set()
  const seen = new Set()

  function walk(file) {
    if (seen.has(file)) return
    seen.add(file)
    if (!existsSync(file)) return
    const source = readFileSync(file, "utf8")
    const specs = new Set()
    for (const found of source.matchAll(/from\s*["']([^"']+)["']/g)) specs.add(found[1])
    for (const found of source.matchAll(/import\s*["']([^"']+)["']/g)) specs.add(found[1])
    for (const found of source.matchAll(/import\s*\(\s*["']([^"']+)["']\s*\)/g)) specs.add(found[1])
    for (const spec of specs) {
      if (spec.startsWith("node:")) {
        nodeBuiltins.add(spec)
        continue
      }
      const next = spec.startsWith(".") ? resolve(dirname(file), spec) : packageFile(file, spec)
      if (next == null) continue
      let real = next
      try {
        real = realpathSync(next)
      } catch {
        continue
      }
      if (real.includes("/node_modules/@plylang/plylang/")) continue
      if (real.includes("/node_modules/") && !real.includes("/node_modules/@plylang/")) continue
      walk(real)
    }
  }

  walk(entryFile)
  return nodeBuiltins
}

describe("Cloudflare Worker host", () => {
  it("exposes env bindings on contextOf with a null-prototype default", () => {
    const nodeCtx = contextOf(requestOf("GET", "http://kit.local/", strMap(), ""), undefined)
    assert.equal(Object.keys(nodeCtx.env).length, 0)
    assert.equal(Object.getPrototypeOf(nodeCtx.env), null)

    const bound = requestOf("GET", "http://kit.local/", strMap(), "")
    bound.env = { ASSETS: true }
    const workerCtx = contextOf(bound, undefined)
    assert.equal(workerCtx.env.ASSETS, true)
  })

  it("renders live pages on blankRecord and serves cached pages on carried records", async () => {
    let loads = 0
    const plain = staticRoute(
      pageWith(
        "/plain",
        () => {
          loads += 1
          return taskOf(okResult({ title: "Live" }))
        },
        (_ctx, data) => line(data.title),
      ),
    )

    const liveHost = worker(application([plain]), emptyManifest())
    const liveRes = await liveHost.fetch(new Request("http://kit.local/plain"), {}, {})
    assert.equal(liveRes.status, 200)
    assert.equal((await liveRes.text()).includes("Live"), true)
    assert.equal(loads, 1)

    loads = 0
    const cachedHost = worker(
      application([plain]),
      withPrerenderedPages(
        emptyManifest(),
        strMap({ "/plain": "<!doctype html><html><body><p>Cached</p></body></html>" }),
      ),
    )
    const cachedRes = await cachedHost.fetch(new Request("http://kit.local/plain"), {}, {})
    const cachedText = await cachedRes.text()
    assert.equal(cachedRes.status, 200)
    assert.equal(cachedText.includes("Cached"), true, cachedText)
    assert.equal(cachedText.includes("Live"), false, cachedText)
    assert.equal(loads, 0)
  })

  it("gates /live WebSocket upgrades through middleware before forwarding to KIT_LIVE", async () => {
    let liveUpgraded = 0
    const liveEnv = {
      KIT_LIVE: {
        getByName() {
          return {
            fetch() {
              liveUpgraded += 1
              return new Response("upgraded", { status: 200 })
            },
          }
        },
      },
    }
    const authLiveLayer = whenContext(
      (ctx) => {
        const token = reqHeader(ctx, "x-auth")
        return !(token.$$tag === "Just" && token.value === "ok")
      },
      shortCircuit(() => taskOf(errorResponse(403, "forbidden"))),
    )
    const guardedLiveHost = worker(
      withMiddleware(application([liveRoute()]), [authLiveLayer]),
      emptyManifest(),
    )

    const blockedUpgrade = await guardedLiveHost.fetch(
      new Request("http://kit.local/live", { headers: { upgrade: "websocket" } }),
      liveEnv,
      {},
    )
    assert.equal(blockedUpgrade.status, 403)
    assert.equal(liveUpgraded, 0)

    const allowedUpgrade = await guardedLiveHost.fetch(
      new Request("http://kit.local/live", { headers: { upgrade: "websocket", "x-auth": "ok" } }),
      liveEnv,
      {},
    )
    assert.equal(allowedUpgrade.status, 200)
    assert.equal(await allowedUpgrade.text(), "upgraded")
    assert.equal(liveUpgraded, 1)
  })

  it("broadcasts frames to connected sockets via KitLive Durable Object", async () => {
    const sent = []
    const memory = {
      list: [],
      acceptWebSocket(socket) {
        this.list.push(socket)
      },
      getWebSockets() {
        return this.list
      },
    }
    memory.acceptWebSocket({
      send(value) {
        sent.push(String(value))
      },
    })

    const kitLive = new KitLive(memory, {})
    const postedFrame = await kitLive.fetch(
      new Request("https://kit.live/frame", {
        method: "POST",
        body: '{"data":"n"}',
      }),
    )
    assert.equal(postedFrame.status, 204)
    assert.deepEqual(sent, ['{"data":"n"}'])
  })

  it("streams SSE channel frames on the Worker host", async () => {
    const board = withHeartbeat(sseChannel("/board"), 0)
    const tell = endpoint(
      "/tell",
      methodHandler("POST", () => {
        perform(publishSse(board, liveEvent("one")))
        perform(publishSse(board, liveEvent("two")))
        return taskOf(Respond(text("told")))
      }),
    )
    const boardHost = worker(application([sseRoute(board), tell]), emptyManifest())
    const openedBoard = await boardHost.fetch(new Request("http://kit.local/board"), {}, {})
    assert.equal(openedBoard.status, 200)
    assert.equal(openedBoard.headers.get("content-type"), "text/event-stream; charset=utf-8")

    const boardReader = openedBoard.body.getReader()
    const boardDecoder = new TextDecoder()
    let boardText = ""
    let timer
    try {
      const readBoard = (async () => {
        while (!boardText.includes("data: two")) {
          const next = await boardReader.read()
          if (next.done) break
          boardText += boardDecoder.decode(next.value, { stream: true })
        }
      })()
      const told = await boardHost.fetch(
        new Request("http://kit.local/tell", { method: "POST", body: "" }),
        {},
        {},
      )
      assert.equal(told.status, 200)
      assert.equal(await told.text(), "told")

      const boardLate = new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("board frame missing: " + JSON.stringify(boardText))),
          1000,
        )
      })
      await Promise.race([readBoard, boardLate])
      assert.match(boardText, /data: one/)
      assert.match(boardText, /data: two/)
    } finally {
      clearTimeout(timer)
      await boardReader.cancel().catch(() => {})
    }
  })

  it("keeps Host/Worker and core Kit barrel free of node:fs, node:http, and node:fs/promises", () => {
    for (const entry of ["../dist/Host/Worker.js", "../dist/Kit.js"]) {
      const nodeBuiltins = collectNodeBuiltins(resolve(here, entry))
      assert.equal(nodeBuiltins.has("node:fs"), false, `${entry}: ${[...nodeBuiltins].join(" ")}`)
      assert.equal(nodeBuiltins.has("node:http"), false, `${entry}: ${[...nodeBuiltins].join(" ")}`)
      assert.equal(nodeBuiltins.has("node:fs/promises"), false, `${entry}: ${[...nodeBuiltins].join(" ")}`)
      assert.equal(nodeBuiltins.has("node:crypto"), true, `${entry}: ${[...nodeBuiltins].join(" ")}`)
    }
  })
})
