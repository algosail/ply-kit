import assert from "node:assert/strict"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, perform } from "@plylang/effect"
import { makeTask, fork, cancel } from "@plylang/task/Core"
import { Entry, fromEntries, lookup } from "@plylang/map"
import { equal_str } from "@plylang/prelude/Setoid"
import { lte_str } from "@plylang/prelude/Ord"
import { text as textNode, child } from "@plylang/dom"
import { main_, p } from "@plylang/dom/Html"
import { staticTextNode } from "@plylang/dom/Core/Element"
import { addSingleChild } from "@plylang/dom/Core/Combine"
import { listen, serverPort, closeServer } from "../dist/Host/Node.js"
import { contextOf } from "../dist/Http/Context.js"
import { requestOf } from "../dist/Http/Request.js"
import { wait } from "../foreign/Host/Node.js"

const ordStr = { lte: lte_str, Setoid: { equal: equal_str } }

export function strMap(obj = {}) {
  return fromEntries(ordStr, Object.entries(obj).map(([k, v]) => Entry(k, v)))
}

export function mapGet(map, key) {
  const found = lookup(ordStr, map, key)
  return found.$$tag === "Just" ? found.value : undefined
}

const textStr = { textNode: staticTextNode }
const childHtml = { appendChild: addSingleChild }

export function line(value) {
  return textNode(textStr, p(), value)
}

export function wrapMain(_ctx, slot) {
  return child(childHtml, main_(), slot)
}

export async function withRunning(app, run) {
  const heard = await wait(listen(app, 0))
  assert.equal(heard.$$tag, "Right")
  const running = heard.value
  const port = serverPort(running)
  try {
    return await run(`http://127.0.0.1:${port}`, port)
  } finally {
    perform(closeServer(running))
  }
}

export async function socketOpen(url, onMessage) {
  const socket = new WebSocket(url)
  socket.addEventListener("message", onMessage)
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", () => resolve())
    socket.addEventListener("error", () => reject(new Error(`socket failed ${url}`)))
  })
  return socket
}

export function tokenFrom(response) {
  const header = response.headers.get("set-cookie") ?? ""
  const matched = /^kit-csrf=([^;]*)/.exec(header)
  return matched ? matched[1] : ""
}

export async function withTempDir(prefix, run) {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  try {
    return await run(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export function taskOf(value) {
  return makeTask((reply) => {
    perform(reply(value))
    return Effect(() => undefined)
  })
}

export function taskChain(task, next) {
  return makeTask((reply) => {
    let inner = null
    const outer = perform(
      fork(task, (value) =>
        Effect(() => {
          inner = perform(fork(next(value), reply))
        }),
      ),
    )
    return Effect(() => {
      perform(cancel(outer))
      if (inner != null) perform(cancel(inner))
    })
  })
}

export function liveContext(page) {
  return contextOf(requestOf("GET", page, strMap(), ""), undefined)
}
