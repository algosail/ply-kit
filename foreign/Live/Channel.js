const process = { tag: "Process" }
const readers = new Set()
const posts = new WeakMap()

export function liveChannel(env) {
  const stub = liveStub(env)
  if (stub == null) return process
  return { tag: "Object", env, stub }
}

export function broadcastRaw(channel, text) {
  if (!channel || (channel.tag !== "Process" && channel.tag !== "Object")) return
  const payload = String(text)
  if (channel.tag === "Object") {
    const job = channel.stub.fetch(new Request("https://kit.live/frame", {
      method: "POST",
      body: payload,
    })).then((response) => {
      if (response.body != null) return response.body.cancel()
    })
    let list = posts.get(channel.env)
    if (list == null) {
      list = []
      posts.set(channel.env, list)
    }
    list.push(job)
    return
  }
  for (const send of readers) {
    try {
      send(payload)
    } catch {
      readers.delete(send)
    }
  }
}

export function flushLive(env) {
  if (env == null || typeof env !== "object") return Promise.resolve()
  const list = posts.get(env)
  if (list == null) return Promise.resolve()
  posts.delete(env)
  return Promise.all(list)
}

import { liveStub } from "./KitLive.js"

export function attachLive(send) {
  readers.add(send)
  return () => {
    readers.delete(send)
  }
}
