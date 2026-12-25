import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { Window } from "happy-dom"
import { perform } from "@plylang/effect"
import { startNavigation } from "../dist/Client/Navigate.js"

describe("client anchor navigation", () => {
  it("handles same-page #anchor links, popstate hash changes, and cross-page #hash navigation without reloading", async (t) => {
    const previous = {
      window: globalThis.window,
      document: globalThis.document,
      location: globalThis.location,
      history: globalThis.history,
      Element: globalThis.Element,
      HTMLFormElement: globalThis.HTMLFormElement,
      DOMParser: globalThis.DOMParser,
      fetch: globalThis.fetch,
    }
    const window = new Window({
      url: "http://kit.local/",
      settings: { disableJavaScriptFileLoading: true },
    })

    t.after(async () => {
      globalThis.document = previous.document
      globalThis.window = previous.window
      globalThis.location = previous.location
      globalThis.history = previous.history
      globalThis.Element = previous.Element
      globalThis.HTMLFormElement = previous.HTMLFormElement
      globalThis.DOMParser = previous.DOMParser
      globalThis.fetch = previous.fetch
      await window.happyDOM?.close?.()
    })

    window.document.head.innerHTML =
      '<style data-css="ply-page">.xold{color:red}</style><style data-css="ply-part">.xstale{border:0}</style>'
    window.document.body.innerHTML =
      '<div id="kit-root"><a id="jump" href="#method">Метод</a><a id="other" href="/guide#srs">Справка</a><section id="method"></section></div>'

    let reloads = 0
    let fetches = 0
    const scrolledTo = []
    const scrolledY = []
    const method = window.document.getElementById("method")
    method.scrollIntoView = () => { scrolledTo.push("method") }
    window.location.reload = () => { reloads += 1 }
    window.scrollTo = (_x, y) => { scrolledY.push(y) }
    Object.defineProperty(window, "scrollY", { value: 240, configurable: true })

    globalThis.window = window
    globalThis.document = window.document
    globalThis.location = window.location
    globalThis.history = window.history
    globalThis.Element = window.Element
    globalThis.HTMLFormElement = window.HTMLFormElement
    globalThis.DOMParser = window.DOMParser
    globalThis.fetch = async (url) => {
      fetches += 1
      return {
        status: 200,
        url: String(url).split("#")[0],
        headers: new Map([["content-type", "text/html; charset=utf-8"]]),
        text: async () =>
          '<!doctype html><html><head><title>Guide</title><style data-css="ply-page">.xnew{color:blue}</style></head><body><div id="kit-root"><section id="srs">SRS</section></div></body></html>',
      }
    }

    perform(startNavigation())
    const initialState = window.history.state

    // 1. Same-page #anchor click: browser handles natively (no preventDefault, no fetch)
    const link = window.document.getElementById("jump")
    const clickEvent = new window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
    link.dispatchEvent(clickEvent)
    assert.equal(clickEvent.defaultPrevented, false)
    assert.equal(fetches, 0)

    // 2. Native hash navigation fires popstate with state: null (NoMark) — must NOT reload
    window.location.hash = "#method"
    window.dispatchEvent(new window.PopStateEvent("popstate", { state: null }))
    assert.equal(reloads, 0)
    assert.equal(fetches, 0)
    assert.deepEqual(scrolledTo, ["method"])

    // 3. Back from /#method to / (same path, no hash) — restores saved scroll without reloading
    window.history.replaceState(initialState, "", "/")
    window.dispatchEvent(new window.PopStateEvent("popstate", { state: initialState }))
    assert.equal(reloads, 0)
    assert.equal(fetches, 0)
    assert.deepEqual(scrolledY, [240])

    // 4. Cross-page link with #hash preserves #srs in URL even though fetch response.url strips it
    const other = window.document.getElementById("other")
    const crossClick = new window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
    other.dispatchEvent(crossClick)
    assert.equal(crossClick.defaultPrevented, true)

    await new Promise((r) => setTimeout(r, 20))
    assert.equal(fetches, 1)
    assert.equal(reloads, 0)
    assert.equal(window.location.pathname, "/guide")
    assert.equal(window.location.hash, "#srs")
    const pageStyles = window.document.head.querySelectorAll('style[data-css="ply-page"]')
    assert.equal(pageStyles.length, 1)
    assert.equal(pageStyles[0].textContent, ".xnew{color:blue}")
    assert.equal(window.document.head.querySelectorAll('style[data-css="ply-part"]').length, 0)
  })
})
