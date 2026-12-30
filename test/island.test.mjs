import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { build as esbuild } from "esbuild"
import { Window } from "happy-dom"
import { render, text } from "@plylang/dom"
import { span } from "@plylang/dom/Html"
import { staticTextNode } from "@plylang/dom/Core/Element"
import { island } from "../dist/Html/Island.js"
import { hydratePage } from "../dist/Client/Hydrate.js"
import { islandServerPlugin, instrumentIslandSource } from "../bin/IslandPlugin.js"

const here = dirname(fileURLToPath(import.meta.url))
const kitRoot = resolve(here, "..")
const fixturePath = resolve(here, "./fixtures/counter-island.mjs")
const fixtureUrl = pathToFileURL(fixturePath).href

async function buildInstrumentedCounter(t) {
  const temp = mkdtempSync(join(tmpdir(), "kit-island-test-"))
  t.after(() => rmSync(temp, { recursive: true, force: true }))

  const islandDir = join(temp, "dist", "Island")
  mkdirSync(islandDir, { recursive: true })
  writeFileSync(join(islandDir, "Counter.js"), readFileSync(fixturePath, "utf8"))

  const islandModUrl = pathToFileURL(resolve(kitRoot, "dist/Html/Island.js")).href
  const entry = join(temp, "server-entry.js")
  writeFileSync(
    entry,
    `import { island } from ${JSON.stringify(resolve(kitRoot, "dist/Html/Island.js"))}\n` +
      `import { counter, normalizeInitial } from "./dist/Island/Counter.js"\n` +
      `export function renderCounter(n) { return island(n, (x) => counter(x)) }\n` +
      `export function renderNormalized(n) { return island(n, (x) => counter(normalizeInitial(x))) }\n` +
      `export function renderNonIsland(x) { return island(x, () => ({ $$tag: "Html", out: undefined, tree: null })) }\n`
  )
  void islandModUrl

  const outfile = join(temp, "server.mjs")
  await esbuild({
    absWorkingDir: temp,
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "es2022",
    nodePaths: [join(kitRoot, "node_modules")],
    define: { "globalThis.__kitServer": "true" },
    plugins: [islandServerPlugin(temp, "dist")],
  })

  return import(pathToFileURL(outfile).href)
}

describe("island SSR, esbuild instrumentation, and hydration", () => {
  it("instruments only export function declarations in dist/Island/ modules", () => {
    const src =
      `export const Props = (a) => ({ $$tag: "Props", a });\n` +
      `export function myPlayer(v0) { return v0; }\n`
    const out = instrumentIslandSource(src, "Island/Audio/Player")
    assert.equal(out.includes('export const Props ='), true)
    assert.equal(out.includes('function __kit_orig_myPlayer(v0)'), true)
    assert.equal(out.includes('__t("Island/Audio/Player", "myPlayer", __a, __kit_orig_myPlayer)'), true)
  })

  it("auto-discovers module URL, arbitrary export name, and args without path strings", async (t) => {
    const server = await buildInstrumentedCounter(t)
    const html = render(server.renderCounter(4))

    assert.equal(html.includes('data-island="Island/Counter#counter"'), true, html)
    assert.equal(html.includes("/_kit/app/dist/Island/Counter.js"), true, html)
    assert.equal(html.includes("&quot;fn&quot;:&quot;counter&quot;"), true, html)
    assert.equal(html.includes("&quot;args&quot;:[4]"), true, html)
    assert.equal(html.includes(">Pull<"), true, html)
    assert.equal(html.includes(">4<"), true, html)
  })

  it("ignores non-Html helpers and nested Html helpers inside an island", async (t) => {
    const server = await buildInstrumentedCounter(t)
    const html = render(server.renderNormalized(7))

    assert.equal(html.includes('data-island="Island/Counter#counter"'), true, html)
    assert.equal(html.includes("&quot;args&quot;:[7]"), true, html)
  })

  it("throws a clear error on server SSR when quotation calls no src/Island/ Html function", async (t) => {
    const server = await buildInstrumentedCounter(t)
    assert.throws(
      () => server.renderNonIsland(1),
      /did not call any exported Html function from src\/Island\//
    )
  })

  it("rejects non-serializable function props across the island boundary", async (t) => {
    const server = await buildInstrumentedCounter(t)
    assert.throws(
      () => server.renderCounter(() => {}),
      /non-serializable function/
    )
  })

  it("renders cleanly outside kit server (e.g. plylang test)", () => {
    const textStr = { textNode: staticTextNode }
    const html = render(island("ok", (s) => text(textStr, span(), s)))
    assert.equal(html, "<span>ok</span>")
  })

  it("hydrates arbitrary export name with hydratePage() and updates reactively on clicks", async (t) => {
    const server = await buildInstrumentedCounter(t)
    const html = render(server.renderCounter(4)).replaceAll(
      "/_kit/app/dist/Island/Counter.js",
      fixtureUrl
    )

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
    assert.equal(root.getAttribute("data-island"), "Island/Counter#counter")
    assert.equal(node.data, "4", root.outerHTML)
    assert.equal(button.textContent, "Pull")

    button.click()
    button.click()
    assert.equal(node.data, "6", root.outerHTML)
    assert.equal(number.firstChild, node)
    assert.equal(root.getAttribute("data-island"), "Island/Counter#counter")
  })

  it("tree-shakes server node:crypto when a browser bundle imports island from @plylang/kit", async (t) => {
    const temp = mkdtempSync(join(tmpdir(), "kit-treeshake-"))
    t.after(() => rmSync(temp, { recursive: true, force: true }))

    const result = await esbuild({
      absWorkingDir: kitRoot,
      stdin: {
        contents: `import { island } from "./dist/Kit.js"\nconsole.log(island)\n`,
        resolveDir: kitRoot,
        loader: "js",
      },
      bundle: true,
      write: false,
      format: "esm",
      platform: "browser",
      target: "es2022",
      external: ["node:*"],
    })

    const code = result.outputFiles[0].text
    assert.equal(code.includes("node:crypto"), false, code)
  })
})
