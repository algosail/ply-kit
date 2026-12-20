// The platform host. /live with Upgrade is KitLive's 101. A frame is flushed to that object.
// An application channel is an open reply. This host writes its bytes.
export function host(answer, record) {
  const prefix = prefixOf(record)
  return {
    fetch(request, env, ctx) {
      return draw(answer, request, env, ctx, prefix)
    },
  }
}

import { Entry } from "@plylang/map"
import { Just, Nothing } from "@plylang/maybe"
import { hostRequest } from "../../dist/Http/Request.js"
import { emptyBindings } from "../Http/Request.js"
import { flushLive } from "../Live/Channel.js"
import { openLive } from "../Live/KitLive.js"
import { attach } from "../Live/Broker.js"
import { textOf, wait } from "./Wait.js"

const encoder = new TextEncoder()

function prefixOf(record) {
  const raw = record?.files
  const files =
    raw != null && typeof raw === "object" && raw.$$tag === "Just"
      ? raw.value
      : typeof raw === "string"
        ? raw
        : ""
  if (files === "") return ""
  return files.endsWith("/") ? files : `${files}/`
}

function ownsFile(pathname, prefix) {
  if (prefix === "") return false
  const bare = prefix.slice(0, -1)
  return pathname === bare || pathname.startsWith(prefix)
}

async function fromAssets(request, env, prefix) {
  if (request.method !== "GET" && request.method !== "HEAD") return null
  const assets = env && env.ASSETS
  if (assets == null || typeof assets.fetch !== "function") return null
  let pathname = "/"
  try {
    pathname = new URL(request.url).pathname
  } catch {
    return null
  }
  if (!ownsFile(pathname, prefix)) return null
  const response = await assets.fetch(request)
  if (request.method !== "HEAD") return response
  if (response.body) await response.body.cancel()
  return new Response(null, { status: response.status, headers: response.headers })
}

async function fromWeb(request, env) {
  const entries = []
  let ip = ""
  request.headers.forEach((value, key) => {
    const k = String(key).toLowerCase()
    const v = String(value)
    entries.push(Entry(k, v))
    if (k === "cf-connecting-ip") ip = v
  })
  const bytes = request.method === "GET" || request.method === "HEAD"
    ? new Uint8Array()
    : new Uint8Array(await request.arrayBuffer())
  const body = new TextDecoder().decode(bytes)
  const bindings = env != null && typeof env === "object" ? env : emptyBindings()
  return hostRequest(
    request.method || "GET",
    request.url,
    entries,
    body,
    ip ? Just(ip) : Nothing,
    bindings,
  )
}

function cookieLines(cookies) {
  const lines = []
  for (const cookie of cookies ?? []) {
    const line = String(cookie ?? "")
    if (line !== "" && !line.includes("\r") && !line.includes("\n")) lines.push(line)
  }
  return lines
}

function copyHeaders(reply) {
  const headers = new Headers()
  for (const entry of reply?.headers ?? []) {
    if (entry != null && entry.value != null) headers.set(String(entry.key), String(entry.value))
  }
  for (const line of cookieLines(reply?.cookies)) headers.append("set-cookie", line)
  return headers
}

function openBody(reply) {
  let timer = null
  let leave = null
  const stop = () => {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
    if (leave !== null) {
      const held = leave
      leave = null
      held()
    }
  }
  return new ReadableStream({
    start(controller) {
      const send = (text) => {
        try {
          controller.enqueue(encoder.encode(text))
        } catch {
          stop()
        }
      }
      const replay = typeof reply.replayBody === "string" ? reply.replayBody : ""
      if (replay !== "") send(replay)
      leave = attach(reply.channelId, send)
      const rawHeartbeat = reply.heartbeatMs
      const heartbeat =
        rawHeartbeat != null && typeof rawHeartbeat === "object" && rawHeartbeat.$$tag === "Just"
          ? rawHeartbeat.value
          : typeof rawHeartbeat === "number"
            ? rawHeartbeat
            : 0
      if (typeof heartbeat === "number" && heartbeat > 0) {
        timer = setInterval(() => send(": ping\n\n"), heartbeat)
      }
    },
    cancel() {
      stop()
    },
  })
}

function isLiveClaim(reply) {
  return (
    reply?.$$tag === "WireText" &&
    Array.isArray(reply.headers) &&
    reply.headers.some((entry) => entry != null && entry.key === "kit-socket" && entry.value === "1")
  )
}

function webReply(reply) {
  const headers = copyHeaders(reply)
  if (reply?.$$tag === "WireStream") {
    return new Response(openBody(reply), { status: reply.status, headers })
  }
  if (reply?.$$tag === "WireBytes") {
    return new Response(reply.bytes, { status: reply.status ?? 200, headers })
  }
  return new Response(reply?.body ?? "", { status: reply?.status ?? 200, headers })
}

async function draw(answer, request, env, ctx, prefix) {
  try {
    const asset = await fromAssets(request, env, prefix)
    if (asset) return asset
    const kit = await fromWeb(request, env)
    const reply = await wait(answer(kit))
    if (isLiveClaim(reply)) {
      const handed = openLive(request, env)
      if (handed) return handed
      return new Response("live socket unavailable", { status: 501 })
    }
    const flush = flushLive(env)
    if (ctx != null && typeof ctx.waitUntil === "function") ctx.waitUntil(flush)
    else await flush
    return webReply(reply)
  } catch (error) {
    return new Response(textOf(error), {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    })
  }
}
