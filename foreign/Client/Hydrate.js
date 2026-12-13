// Thin island hydration runtime. Navigation and /live logic live in Client/Navigate.ply.

import { perform } from "@plylang/effect"
import { hydrateComponent, hydrateHtml } from "@plylang/dom/Core/Component"

function hydrateView(node, view) {
  if (view != null && view.$$tag === "Component") return hydrateComponent(node, view)
  return hydrateHtml(node, view)
}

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
  } catch {
    return null
  }
  if (props == null || typeof props.url !== "string" || props.url === "") return null
  if (!Object.prototype.hasOwnProperty.call(props, "data")) return null
  return { name, props }
}

async function openIsland(el) {
  if (claimed.has(el)) return
  const read = readProps(el)
  if (read == null) return
  claimed.add(el)
  let loaded
  try {
    loaded = await import(read.props.url)
  } catch (error) {
    console.error("kit island " + read.name, error)
    return
  }
  const word = loaded.view
  if (typeof word !== "function") return
  const view = word(read.props.data)
  const stop = perform(hydrateView(el, view))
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
