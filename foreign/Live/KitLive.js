// The free channel that outlives one isolate. One object, the same scope as the process channel.
// The worker forwards the /live upgrade here and returns this 101. A frame is a short POST.
// The page response does not carry the socket. An application SSE channel is not this object.

const liveName = "kit"

export class KitLive {
  constructor(ctx, env) {
    this.ctx = ctx
    this.env = env
  }

  async fetch(request) {
    const upgrade = request.headers.get("upgrade")
    if (upgrade != null && upgrade.toLowerCase() === "websocket") {
      const pair = new WebSocketPair()
      const client = pair[0]
      const server = pair[1]
      this.ctx.acceptWebSocket(server)
      return new Response(null, { status: 101, webSocket: client })
    }
    if (request.method === "POST") {
      const text = await request.text()
      for (const socket of this.ctx.getWebSockets()) {
        try {
          socket.send(text)
        } catch {
          // A socket that has already closed is left for the runtime.
        }
      }
      return new Response(null, { status: 204 })
    }
    return new Response("upgrade required", {
      status: 426,
      headers: { upgrade: "websocket" },
    })
  }
}

export function liveStub(env) {
  const ns = env && env.KIT_LIVE
  if (ns == null || typeof ns.getByName !== "function") return null
  return ns.getByName(liveName)
}

export function openLive(request, env) {
  if (!wantsLive(request)) return null
  const stub = liveStub(env)
  if (stub == null) return null
  return stub.fetch(request)
}

function wantsLive(request) {
  if (request == null || request.method !== "GET") return false
  const upgrade = request.headers.get("upgrade")
  if (upgrade == null || upgrade.toLowerCase() !== "websocket") return false
  try {
    return new URL(request.url).pathname === "/live"
  } catch {
    return false
  }
}
