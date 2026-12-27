// Thin island hydration runtime. Navigation and /live logic live in Client/Navigate.ply.

import { perform } from "@plylang/effect"
import { hydrate } from "@plylang/dom"

const claimed = new WeakSet()
const stops = new WeakMap()

export function hasLiveMeta() {
  return globalThis.document != null && document.querySelector('meta[name="kit-live"]') != null
}

export function silenceIslands(root) {
  if (root == null) return
  const found = []
  if (root.nodeType === 1 && stops.has(root)) found.push(root)
  if (root.querySelectorAll != null) {
    for (const el of root.querySelectorAll("[data-island]")) found.push(el)
  }
  for (const el of found) {
    const stop = stops.get(el)
    stops.delete(el)
    claimed.delete(el)
    if (stop != null) perform(stop)
  }
}

function islandsIn(root) {
  const found = []
  if (root != null && root.nodeType === 1 && root.hasAttribute("data-island")) found.push(root)
  if (root != null && root.querySelectorAll != null) {
    found.push(...root.querySelectorAll("[data-island]"))
  }
  return found
}

function readProps(el) {
  const name = el.getAttribute("data-island")
  if (typeof name !== "string" || name === "") return null
  let props
  try {
    props = JSON.parse(el.getAttribute("data-props") || "")
  } catch (error) {
    console.error("kit island " + name + ": invalid data-props JSON", error)
    return null
  }
  if (props == null || typeof props.url !== "string" || props.url === "") {
    console.error("kit island " + name + ": missing props.url")
    return null
  }
  const fn = typeof props.fn === "string" && props.fn !== "" ? props.fn : "view"
  const args = Array.isArray(props.args)
    ? props.args
    : Object.prototype.hasOwnProperty.call(props, "data")
      ? [props.data]
      : null
  if (args == null) {
    console.error("kit island " + name + ": missing props.args")
    return null
  }
  return { name, url: props.url, fn, args }
}

async function openIsland(el) {
  if (claimed.has(el)) return
  const read = readProps(el)
  if (read == null) return
  claimed.add(el)
  let loaded
  try {
    loaded = await import(read.url)
  } catch (error) {
    console.error("kit island " + read.name + ": failed to load " + read.url, error)
    return
  }
  const word = loaded[read.fn]
  if (typeof word !== "function") {
    console.error(
      "kit island " + read.name + ": export " + JSON.stringify(read.fn) + " not found in " + read.url
    )
    return
  }
  const view = word(...read.args)
  const stop = perform(hydrate(el, view))
  stops.set(el, stop)
}

export function mountIslands(root) {
  if (root == null) return Promise.resolve()
  return Promise.all(islandsIn(root).map((el) => openIsland(el))).then(() => undefined)
}

export function mountBodyIslands() {
  if (globalThis.document == null || document.body == null) return Promise.resolve()
  return mountIslands(document.body)
}
