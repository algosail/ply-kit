import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { dirname, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { Window } from "../../ply-dom/node_modules/happy-dom/lib/index.js"
import { renderComponent } from "@plylang/dom/Core/Component"
import { view } from "./fixtures/counter-island.mjs"
import { hydratePage } from "../dist/Client/Hydrate.js"

const here = dirname(fileURLToPath(import.meta.url))
const author = pathToFileURL(resolve(here, "./fixtures/counter-island.mjs")).href

describe("island SSR and hydration", () => {
  it("server-renders Island/Counter with data-island, data-props, and initial count", () => {
    const html = renderComponent(view(4)).replaceAll("/_kit/app/dist/Island/Counter.js", author)
    assert.equal(html.includes('data-island="Island/Counter"'), true, html)
    assert.equal(html.includes("data-props"), true, html)
    assert.equal(html.includes("kit-island"), false, html)
    assert.equal(html.includes(">Pull<"), true, html)
    assert.equal(html.includes(">4<"), true, html)
    assert.equal(html.includes(author), true, html)
  })

  it("hydrates Island/Counter with hydratePage(), updates reactively on clicks, and preserves the text node", async (t) => {
    const html = renderComponent(view(4)).replaceAll("/_kit/app/dist/Island/Counter.js", author)
    const previous = {
      window: globalThis.window,
      document: globalThis.document,
      location: globalThis.location,
    }
    const window = new Window({
      url: "http://kit.local/",
      settings: { disableJavaScriptFileLoading: true },
    })

    t.after(async () => {
      globalThis.document = previous.document
      globalThis.window = previous.window
      globalThis.location = previous.location
      await window.happyDOM?.close?.()
    })

    window.document.body.innerHTML = html
    globalThis.window = window
    globalThis.document = window.document
    globalThis.location = window.location

    await hydratePage()

    const root = window.document.querySelector("[data-island]")
    const button = root.querySelector("button")
    const number = root.querySelector("span")
    const node = number.firstChild
    assert.equal(root.getAttribute("data-island"), "Island/Counter")
    assert.equal(node.data, "4", root.outerHTML)
    assert.equal(button.textContent, "Pull")

    button.click()
    button.click()
    assert.equal(node.data, "6", root.outerHTML)
    assert.equal(number.firstChild, node)
    assert.equal(root.getAttribute("data-island"), "Island/Counter")
  })
})
