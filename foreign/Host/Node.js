import http from "node:http"
import { createHash } from "node:crypto"
import { Entry } from "@plylang/map"
import { Effect } from "@plylang/effect"
import { Just, Nothing } from "@plylang/maybe"
import { hostRequest } from "../../dist/Http/Request.js"
import { emptyBindings } from "../Http/Request.js"
import { attachLive } from "../Live/Channel.js"
import { attach } from "../Live/Broker.js"
import { textOf, wait } from "./Wait.js"

export { wait }

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
const MAX_FRAME = 1_048_576
const OP_TEXT = 0x1
const OP_CLOSE = 0x8
const OP_PING = 0x9
const OP_PONG = 0xa

function clientOf(req) {
  const address = req.socket?.remoteAddress
  return address ? Just(address) : Nothing
}

function headerObject(entries) {
  const out = {}
  for (const entry of entries ?? []) {
    if (entry != null && entry.value != null) out[String(entry.key)] = String(entry.value)
  }
  return out
}

function headerEntriesOf(headers) {
  const out = []
  for (const [key, value] of Object.entries(headers ?? {})) {
    out.push(Entry(String(key).toLowerCase(), Array.isArray(value) ? value.join(", ") : String(value ?? "")))
  }
  return out
}

function nodeRequest(req) {
  const chunks = []
  return new Promise((resolve, reject) => {
    req.on("data", (chunk) => {
      chunks.push(chunk)
    })
    req.on("end", () => {
      const bytes = new Uint8Array(Buffer.concat(chunks))
      const body = new TextDecoder().decode(bytes)
      resolve(
        hostRequest(
          req.method || "GET",
          req.url || "/",
          headerEntriesOf(req.headers),
          body,
          clientOf(req),
          emptyBindings(),
        ),
      )
    })
    req.on("error", reject)
  })
}

function cookieLines(cookies) {
  const lines = []
  for (const cookie of cookies ?? []) {
    const line = String(cookie ?? "")
    if (line !== "" && lineSafe(line)) lines.push(line)
  }
  return lines
}

function send(res, status, headers, cookies, body) {
  const outgoing = { ...headers }
  const lines = cookieLines(cookies)
  if (lines.length === 1) outgoing["set-cookie"] = lines[0]
  else if (lines.length > 1) outgoing["set-cookie"] = lines
  res.writeHead(status, outgoing)
  res.end(body)
}

function writeOpen(res, reply, stops) {
  const headers = headerObject(reply.headers)
  const lines = cookieLines(reply.cookies)
  if (lines.length === 1) headers["set-cookie"] = lines[0]
  else if (lines.length > 1) headers["set-cookie"] = lines
  if (res.socket) res.socket.setNoDelay(true)
  res.writeHead(reply.status ?? 200, headers)
  if (typeof res.flushHeaders === "function") res.flushHeaders()

  let timer = null
  let leave = null
  let stopped = false
  const stop = (mode) => {
    if (stopped) return
    stopped = true
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
    if (leave !== null) {
      const held = leave
      leave = null
      held()
    }
    stops.delete(stop)
    if (mode === "end" && !res.writableEnded) res.end()
    else if (mode === "destroy" && !res.destroyed) res.destroy()
  }
  stops.add(stop)

  const writeChunk = (text) => {
    if (stopped || res.writableEnded || res.destroyed) return
    try {
      res.write(text)
    } catch {
      stop("destroy")
    }
  }
  const replay = typeof reply.replayBody === "string" ? reply.replayBody : ""
  if (replay !== "") writeChunk(replay)
  leave = attach(reply.channelId, writeChunk)
  const rawHeartbeat = reply.heartbeatMs
  const heartbeat =
    rawHeartbeat != null && typeof rawHeartbeat === "object" && rawHeartbeat.$$tag === "Just"
      ? rawHeartbeat.value
      : typeof rawHeartbeat === "number"
        ? rawHeartbeat
        : 0
  if (typeof heartbeat === "number" && heartbeat > 0) {
    timer = setInterval(() => writeChunk(": ping\n\n"), heartbeat)
    if (typeof timer.unref === "function") timer.unref()
  }

  res.on("close", () => stop("quiet"))
  res.on("error", () => stop("destroy"))
}

function writeReply(res, reply, stops) {
  if (reply?.$$tag === "WireStream") {
    writeOpen(res, reply, stops)
    return
  }
  if (reply?.$$tag === "WireBytes") {
    send(res, reply.status, headerObject(reply.headers), reply.cookies, reply.bytes)
    return
  }
  send(res, reply.status, headerObject(reply.headers), reply.cookies, reply.body ?? "")
}

async function serve(req, res, handler, stops) {
  try {
    const request = await nodeRequest(req)
    const reply = await wait(handler(request))
    writeReply(res, reply, stops)
  } catch (error) {
    if (res.headersSent) {
      res.destroy()
      return
    }
    res.writeHead(500, { "content-type": "text/plain; charset=utf-8" })
    res.end(textOf(error))
  }
}

function lineSafe(value) {
  return !String(value).includes("\r") && !String(value).includes("\n")
}

function phraseOf(status) {
  if (status === 101) return "Switching Protocols"
  if (status === 200) return "OK"
  if (status === 204) return "No Content"
  if (status === 301) return "Moved Permanently"
  if (status === 302) return "Found"
  if (status === 303) return "See Other"
  if (status === 307) return "Temporary Redirect"
  if (status === 308) return "Permanent Redirect"
  if (status === 403) return "Forbidden"
  if (status === 404) return "Not Found"
  if (status === 405) return "Method Not Allowed"
  if (status === 426) return "Upgrade Required"
  if (status === 500) return "Internal Server Error"
  return "Error"
}

function replyParts(reply) {
  return {
    status: reply.status,
    headers: headerObject(reply.headers),
    cookies: reply.cookies,
    body: reply.$$tag === "WireText" ? (reply.body ?? "") : "",
  }
}

function isLiveClaim(reply) {
  return (
    reply?.$$tag === "WireText" &&
    Array.isArray(reply.headers) &&
    reply.headers.some((entry) => entry != null && entry.key === "kit-socket" && entry.value === "1")
  )
}

function acceptOf(key) {
  return createHash("sha1").update(key + GUID).digest("base64")
}

function keyOf(message) {
  const raw = message.headers["sec-websocket-key"]
  const key = Array.isArray(raw) ? raw[0] : raw
  return key === undefined || key === "" ? undefined : key
}

function sendFrame(socket, opcode, payload) {
  if (socket.destroyed) return
  const bytes = Buffer.isBuffer(payload) ? payload : Buffer.from(payload)
  const len = bytes.length
  let header
  if (len < 126) {
    header = Buffer.allocUnsafe(2)
    header[0] = 0x80 | opcode
    header[1] = len
  } else if (len < 65536) {
    header = Buffer.allocUnsafe(4)
    header[0] = 0x80 | opcode
    header[1] = 126
    header.writeUInt16BE(len, 2)
  } else {
    header = Buffer.allocUnsafe(10)
    header[0] = 0x80 | opcode
    header[1] = 127
    header.writeBigUInt64BE(BigInt(len), 2)
  }
  socket.write(Buffer.concat([header, bytes]))
}

function takeFrames(buffer, on) {
  let pending = buffer
  while (pending.length >= 2) {
    const first = pending[0] ?? 0
    const second = pending[1] ?? 0
    if ((first & 0x70) !== 0) return undefined
    const opcode = first & 0x0f
    const masked = (second & 0x80) !== 0
    let length = second & 0x7f
    let offset = 2
    if (length === 126) {
      if (pending.length < 4) return pending
      length = pending.readUInt16BE(2)
      offset = 4
    } else if (length === 127) {
      if (pending.length < 10) return pending
      const wide = pending.readBigUInt64BE(2)
      if (wide > BigInt(MAX_FRAME)) return undefined
      length = Number(wide)
      offset = 10
    }
    if (length > MAX_FRAME) return undefined
    const maskLen = masked ? 4 : 0
    const total = offset + maskLen + length
    if (pending.length < total) return pending
    const payload = Buffer.from(pending.subarray(offset + maskLen, total))
    if (masked) {
      const mask = pending.subarray(offset, offset + 4)
      for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4] ?? 0
    }
    pending = pending.subarray(total)
    if (opcode === OP_PING) on.ping(payload)
    else if (opcode === OP_CLOSE) {
      on.close()
      return pending
    }
  }
  return pending
}

function readFrames(socket, head, on) {
  let pending = Buffer.from(head)
  const take = () => {
    if (pending === undefined) return
    pending = takeFrames(pending, on)
    if (pending !== undefined) return
    if (!socket.destroyed) socket.destroy()
  }
  socket.on("data", (chunk) => {
    if (pending === undefined) return
    const next = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    pending = pending.length === 0 ? next : Buffer.concat([pending, next])
    take()
  })
  take()
}

function requestFrom(message) {
  return hostRequest(
    message.method || "GET",
    message.url || "/",
    headerEntriesOf(message.headers),
    "",
    clientOf(message),
    emptyBindings(),
  )
}

function refuse(socket, reply) {
  if (socket.destroyed) return
  try {
    const parts = replyParts(reply)
    const lines = [`HTTP/1.1 ${parts.status} ${phraseOf(parts.status)}`]
    for (const [key, value] of Object.entries(parts.headers)) {
      if (lineSafe(key) && lineSafe(value)) lines.push(`${key}: ${value}`)
    }
    for (const cookie of cookieLines(parts.cookies)) {
      if (lineSafe(cookie)) lines.push(`set-cookie: ${cookie}`)
    }
    lines.push("connection: close", "", "")
    socket.write(lines.join("\r\n"))
    if (parts.body.length > 0) socket.write(parts.body)
    socket.end()
  } catch {
    if (!socket.destroyed) socket.destroy()
  }
}

function claim(sockets, handler, message, socket, head) {
  sockets.add(socket)
  let stopped = false
  let detach = () => {}
  const stop = () => {
    if (stopped) return
    stopped = true
    detach()
    sockets.delete(socket)
  }
  socket.on("error", () => {
    stop()
    if (!socket.destroyed) socket.destroy()
  })
  socket.on("close", stop)
  let pending
  try {
    pending = wait(handler(requestFrom(message)))
  } catch {
    stop()
    if (!socket.destroyed) socket.destroy()
    return
  }
  pending.then((reply) => {
    if (socket.destroyed) return
    if (!isLiveClaim(reply)) {
      stop()
      refuse(socket, reply)
      return
    }
    const key = keyOf(message)
    if (key === undefined) {
      stop()
      socket.destroy()
      return
    }
    const headers = [
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${acceptOf(key)}`,
      "",
      "",
    ].join("\r\n")
    socket.write(headers)
    detach = attachLive((text) => {
      sendFrame(socket, OP_TEXT, text)
    })
    readFrames(socket, head, {
      ping(payload) {
        sendFrame(socket, OP_PONG, payload)
      },
      close() {
        stop()
        if (socket.destroyed) return
        sendFrame(socket, OP_CLOSE, Buffer.alloc(0))
        socket.end()
      },
    })
  }, () => {
    stop()
    if (!socket.destroyed) socket.destroy()
  })
}

export function openServerAt(host, port, handler) {
  return new Promise((resolve, reject) => {
    const sockets = new Set()
    const stops = new Set()
    const server = http.createServer((req, res) => {
      serve(req, res, handler, stops)
    })
    server.on("upgrade", (message, socket, head) => {
      claim(sockets, handler, message, socket, head)
    })
    server.listen(port, host, () => {
      const address = server.address()
      resolve({
        port: typeof address === "object" && address ? address.port : port,
        close() {
          return Effect(() => {
            for (const stop of [...stops]) stop("destroy")
            stops.clear()
            for (const socket of [...sockets]) socket.destroy()
            sockets.clear()
            server.close()
          })
        },
      })
    })
    server.on("error", reject)
  })
}

export function openServer(port, handler) {
  return openServerAt("127.0.0.1", port, handler)
}

export function serverPort(server) {
  return server.port
}

export function closeServer(server) {
  return server.close()
}
