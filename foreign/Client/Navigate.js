// Thin browser DOM, History, Fetch, and WebSocket primitives for Client/Navigate.ply.
// All routing, validation, state, and reconnect logic lives in Client/Navigate.ply.

import { Just, Nothing } from "@plylang/maybe"
import { Effect, perform } from "@plylang/effect"
import { mountIslands, silenceIslands } from "./Hydrate.js"

export function hasDocument() {
  return globalThis.document != null
}

export function hasWebSocket() {
  return globalThis.document != null && globalThis.WebSocket != null
}

export function locationHref() {
  return globalThis.location ? location.href : ""
}

export function locationOrigin() {
  return globalThis.location ? location.origin : ""
}

export function locationPathSearch() {
  return globalThis.location ? location.pathname + location.search : ""
}

export function locationHash() {
  const h = globalThis.location ? location.hash : ""
  return typeof h === "string" && h.startsWith("#") && h.length > 1 ? Just(h) : Nothing
}

export function goLocation(url) {
  if (globalThis.location) location.href = url
}

export function reloadLocation() {
  if (globalThis.location) location.reload()
}

export function resolveUrl(href, base) {
  try {
    const u = new URL(href, base)
    return Just({
      $$tag: "UrlParts",
      href: u.href,
      origin: u.origin,
      pathSearch: u.pathname + u.search,
    })
  } catch {
    return Nothing
  }
}

export function scrollY() {
  return globalThis.window ? window.scrollY || 0 : 0
}

export function scrollToY(y) {
  if (globalThis.window) window.scrollTo(0, y)
}

export function scrollToHash(hash) {
  if (globalThis.document == null || typeof hash !== "string" || !hash.startsWith("#") || hash.length <= 1) {
    return false
  }
  let id = hash.slice(1)
  try {
    id = decodeURIComponent(id)
  } catch {}
  const target = document.getElementById(id) || document.getElementsByName(id)[0]
  if (target == null || typeof target.scrollIntoView !== "function") return false
  target.scrollIntoView()
  return true
}

export function setScrollManual() {
  if (globalThis.history != null && history.scrollRestoration != null) {
    history.scrollRestoration = "manual"
  }
}

function readMark(state) {
  if (state != null && typeof state.kitPart === "string" && state.kitPart !== "") {
    return { $$tag: "PartMark", value: state.kitPart }
  }
  if (state != null && typeof state.kitPage === "number") {
    return { $$tag: "PageMark", value: state.kitPage }
  }
  return { $$tag: "NoMark" }
}

function writeMark(mark) {
  if (mark.$$tag === "PartMark") return { kitPart: mark.value }
  if (mark.$$tag === "PageMark") return { kitPage: mark.value }
  return null
}

export function historyMark() {
  return globalThis.history != null ? readMark(history.state) : { $$tag: "NoMark" }
}

export function pushHistory(mark, url) {
  if (globalThis.history != null && history.pushState != null) {
    history.pushState(writeMark(mark), "", url)
  }
}

export function replaceHistory(mark) {
  if (globalThis.history != null && history.replaceState != null) {
    const prev = history.state
    const next = prev != null && typeof prev === "object" ? { ...prev, ...writeMark(mark) } : writeMark(mark)
    history.replaceState(next, "")
  }
}

export function hasRegion(id) {
  if (globalThis.document == null) return false
  for (const el of document.querySelectorAll("[data-kit-part]")) {
    if (el.getAttribute("data-kit-part") === id) return true
  }
  return false
}

export function allPartIds() {
  if (globalThis.document == null) return []
  const ids = []
  for (const el of document.querySelectorAll("[data-kit-part]")) {
    const id = el.getAttribute("data-kit-part")
    if (typeof id === "string" && !ids.includes(id)) ids.push(id)
  }
  return ids
}

function insertBeforeRuntime(node) {
  const runtime = document.head.querySelector('style[data-css="ply-runtime"]')
  if (runtime != null) document.head.insertBefore(node, runtime)
  else document.head.appendChild(node)
}

function adoptMarked(next, selector, replacePage) {
  if (replacePage) {
    for (const part of document.head.querySelectorAll('style[data-css="ply-part"]')) {
      part.remove()
    }
  }
  const have = new Set()
  for (const tag of document.head.querySelectorAll(selector)) {
    const id = tag.getAttribute("data-css")
    if (id != null && id !== "ply-page") have.add(id)
  }
  for (const tag of next.querySelectorAll(selector)) {
    const id = tag.getAttribute("data-css")
    if (id == null) continue
    if (id === "ply-page") {
      const imported = document.importNode(tag, true)
      if (replacePage) {
        const prev = document.head.querySelector('style[data-css="ply-page"]')
        if (prev != null) prev.replaceWith(imported)
        else insertBeforeRuntime(imported)
      } else {
        const css = imported.textContent ?? ""
        const exists = Array.from(document.head.querySelectorAll('style[data-css="ply-page"], style[data-css="ply-part"]'))
          .some((el) => el.textContent === css)
        if (!exists && css !== "") {
          imported.setAttribute("data-css", "ply-part")
          insertBeforeRuntime(imported)
        }
      }
      continue
    }
    if (have.has(id)) continue
    have.add(id)
    insertBeforeRuntime(document.importNode(tag, true))
  }
}

function loadScripts(parsed) {
  const have = new Set()
  for (const script of document.scripts) have.add(script.src)
  const waiting = []
  for (const tag of parsed.querySelectorAll("script[type='module'][src]")) {
    const src = new URL(tag.getAttribute("src"), location.href).href
    if (have.has(src)) continue
    have.add(src)
    waiting.push(new Promise((resolve) => {
      const el = document.createElement("script")
      el.type = "module"
      el.src = src
      el.onload = () => resolve()
      el.onerror = () => resolve()
      document.body.appendChild(el)
    }))
  }
  return Promise.all(waiting).then(() => mountIslands(document.body))
}

function paint(change) {
  const reduced = globalThis.matchMedia != null && matchMedia("(prefers-reduced-motion: reduce)").matches
  if (typeof document.startViewTransition !== "function" || reduced) {
    return Promise.resolve().then(change)
  }
  const move = document.startViewTransition(() => change())
  move.ready.catch(() => {})
  move.finished.catch(() => {})
  return move.updateCallbackDone
}

export function applyRegionHtml(id, mode, html, onDone) {
  const parsed = new DOMParser().parseFromString(html, "text/html")
  const brought = parsed.querySelector(`[data-kit-part="${id}"]`)
  let here = null
  for (const el of document.querySelectorAll("[data-kit-part]")) {
    if (el.getAttribute("data-kit-part") === id) { here = el; break }
  }
  if (brought == null || here == null || !here.isConnected) return false
  adoptMarked(parsed, "style[data-css]", false)
  adoptMarked(parsed, "link[data-css]", false)
  const node = document.importNode(brought, true)
  silenceIslands(here)
  if (mode === "append") here.append(...node.childNodes)
  else if (mode === "prepend") here.prepend(...node.childNodes)
  else here.replaceWith(node)
  loadScripts(parsed).then(() => perform(onDone))
  return true
}

export function applyPageHtml(html, beforePaint, onDone) {
  const parsed = new DOMParser().parseFromString(html, "text/html")
  const arriving = parsed.getElementById("kit-root")
  const here = document.getElementById("kit-root")
  if (arriving == null || here == null) return false
  perform(beforePaint)
  paint(() => {
    silenceIslands(here)
    document.title = parsed.title
    adoptMarked(parsed, "style[data-css]", true)
    adoptMarked(parsed, "link[data-css]", false)
    for (const tag of document.head.querySelectorAll("meta[name], meta[property]")) tag.remove()
    for (const tag of parsed.head.querySelectorAll("meta[name], meta[property]")) {
      document.head.appendChild(document.importNode(tag, true))
    }
    const brought = document.importNode(arriving, true)
    here.replaceChildren(...brought.childNodes)
  }).then(() => loadScripts(parsed)).then(() => perform(onDone))
  return true
}

export function noBody() {
  return null
}

export function runFetchHtml(url, method, partHeader, body, onOk, onErr) {
  const headers = { accept: "text/html" }
  if (partHeader !== "") headers["kit-part"] = partHeader
  const init = { method, headers, credentials: "same-origin", cache: "no-store" }
  if (body != null) init.body = body
  fetch(url, init)
    .then(async (response) => {
      const html = await response.text()
      perform(onOk({
        $$tag: "HtmlResp",
        status: response.status,
        contentType: (response.headers.get("content-type") || "").toLowerCase(),
        landed: response.url === "" ? url : response.url,
        html,
      }))
    })
    .catch(() => perform(onErr))
}

function formBodyOf(form, submitter) {
  const data = new FormData(form)
  if (submitter != null && submitter.name) data.append(submitter.name, submitter.value)
  let file = false
  for (const value of data.values()) {
    if (typeof value !== "string") file = true
  }
  const enctype = (form.getAttribute("enctype") || "").toLowerCase()
  if (file || enctype === "multipart/form-data") return { body: data, query: "" }
  const params = new URLSearchParams()
  for (const [key, value] of data) params.append(key, value)
  return { body: params, query: params.toString() }
}

export function listenClicks(onClick) {
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const anchor = event.target instanceof Element ? event.target.closest("a") : null
    if (anchor == null) return
    const href = anchor.getAttribute("href")
    if (href == null) return
    perform(onClick(
      {
        $$tag: "ClickInfo",
        href,
        skip: anchor.hasAttribute("target") || anchor.hasAttribute("download") || anchor.hasAttribute("data-no-kit"),
        into: anchor.getAttribute("data-kit-into") || "",
        mode: anchor.getAttribute("data-kit-mode") || "",
      },
      Effect(() => { event.preventDefault() }),
    ))
  })
}

export function listenSubmits(onSubmit) {
  document.addEventListener("submit", (event) => {
    const form = event.target
    if (!(form instanceof HTMLFormElement) || event.defaultPrevented) return
    const aimEl = event.submitter != null && event.submitter.getAttribute("data-kit-into") ? event.submitter : form
    const built = formBodyOf(form, event.submitter)
    perform(onSubmit(
      {
        $$tag: "SubmitInfo",
        action: form.getAttribute("action") || location.href,
        method: (form.getAttribute("method") || "get").toLowerCase(),
        skip: Boolean(form.getAttribute("target")) || form.hasAttribute("data-no-kit"),
        into: aimEl.getAttribute("data-kit-into") || "",
        mode: aimEl.getAttribute("data-kit-mode") || "",
        query: built.query,
        body: built.body,
      },
      Effect(() => { event.preventDefault() }),
    ))
  })
}

export function listenPop(onPop) {
  window.addEventListener("popstate", (event) => {
    perform(onPop(readMark(event.state)))
  })
}

export function openLiveSocket(url, onOpen, onMessage, onClose) {
  const socket = new WebSocket(url)
  socket.addEventListener("open", () => perform(onOpen))
  socket.addEventListener("message", (event) => perform(onMessage(String(event.data ?? ""))))
  socket.addEventListener("close", () => perform(onClose))
  socket.addEventListener("error", () => socket.close())
}

export function scheduleMs(ms, effect) {
  setTimeout(() => perform(effect), ms)
}
