// Cancellable HTTP fetch, SSE EventSource, and WebSocket streams for browser islands.

export function startFetch(method, url, headerEntries, hasBody, bodyText, onOk, onErr) {
  const controller = new AbortController()
  const ticket = { dead: false, controller }
  const headers = {}
  for (const entry of headerEntries ?? []) {
    if (entry != null && entry.key != null && entry.value != null) {
      headers[String(entry.key)] = String(entry.value)
    }
  }
  const init = { method: String(method || "GET"), headers, signal: controller.signal }
  if (hasBody) init.body = String(bodyText ?? "")
  fetch(url, init)
    .then(async (response) => {
      const text = await response.text()
      return {
        $$tag: "FetchResponse",
        status: response.status,
        ok: response.ok,
        body: text,
      }
    })
    .then(
      (reply) => {
        if (!ticket.dead) onOk(reply)()
      },
      (error) => {
        if (!ticket.dead) onErr(errorText(error))()
      },
    )
  return ticket
}

export function abortFetch(ticket) {
  ticket.dead = true
  ticket.controller.abort()
}

export function openEventSource(url, onFrame) {
  if (typeof EventSource === "undefined") return () => {}
  const source = new EventSource(url)
  source.onmessage = (event) => {
    onFrame(String(event.data ?? ""), "", String(event.lastEventId ?? ""))()
  }
  return () => {
    source.close()
  }
}

export function openWebSocket(url, onFrame) {
  if (typeof WebSocket === "undefined") return () => {}
  const socket = new WebSocket(url)
  socket.addEventListener("message", (event) => {
    try {
      const parsed = JSON.parse(String(event.data ?? ""))
      if (parsed && typeof parsed.data === "string") {
        onFrame(
          parsed.data,
          typeof parsed.event === "string" ? parsed.event : "",
          typeof parsed.id === "string" ? parsed.id : "",
        )()
        return
      }
    } catch {
      // fall through to raw message text
    }
    onFrame(String(event.data ?? ""), "", "")()
  })
  return () => {
    socket.close()
  }
}

export function runCloser(closer) {
  if (typeof closer === "function") closer()
}

function errorText(error) {
  if (typeof error === "string") return error
  if (error && typeof error.message === "string") return error.message
  return String(error)
}
