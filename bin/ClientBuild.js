// Writes the worker script, one minified browser script per island, and one atomic CSS bundle.
// kit build calls these after plylang build. kit dev does not.

import { createHash } from "node:crypto"
import { cpSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { build, buildSync } from "esbuild"
import { discover } from "./Prepare.js"

export async function sealApp(root, moduleName, assets) {
  if (typeof assets !== "string" || assets === "") return null
  const base = resolve(root)
  const list = discover(base, moduleName)
  const entries = {}
  for (const row of list) {
    if (typeof row.js !== "string" || typeof row.url !== "string") continue
    const name = kitName(row.url)
    if (name === "") fail(row.js + " has no /_kit/ name")
    entries[name] = row.js
  }
  const hydrate = hydrateFile(base)
  if (hydrate !== "") entries["pkg/kit/dist/Client/Hydrate"] = hydrate
  const kitDir = resolve(assets, "_kit")
  rmSync(kitDir, { recursive: true, force: true })
  if (Object.keys(entries).length === 0) return null
  const built = await build({
    absWorkingDir: base,
    entryPoints: entries,
    outdir: kitDir,
    bundle: true,
    splitting: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    legalComments: "none",
    minify: true,
    logLevel: "warning",
    metafile: true,
  })
  refuseNode(kitDir)
  return built.metafile ?? null
}

// One script for worker.js. node: stays an import. An application without worker.js writes nothing.
// css is the chunk list the page links. An omitted list leaves the style tags in the header.
export function shakeServer(root, css) {
  const base = resolve(root)
  const entry = join(base, "worker.js")
  if (!isFile(entry)) return
  const options = {
    absWorkingDir: base,
    entryPoints: [entry],
    outfile: join(base, outDir(base), "server.js"),
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    legalComments: "none",
    external: ["node:*", "cloudflare:*"],
    logLevel: "warning",
  }
  if (Array.isArray(css)) options.define = { "globalThis.__kitCss": JSON.stringify(css) }
  buildSync(options)
}

// Rules registered while the compiled modules load, written as one globally deduplicated,
// priority-sorted CSS file under /_kit/css/app.<hash>.css.
export async function sealStyles(root, _metafile, assets) {
  if (typeof assets !== "string" || assets === "") return null
  const base = resolve(root)
  const kitDir = resolve(assets, "_kit")
  const text = await collectStyles(base)
  if (text === "") return []
  const stamp = createHash("sha256").update(text).digest("base64url").slice(0, 8)
  const href = `/_kit/css/app.${stamp}.css`
  const disk = join(kitDir, href.slice("/_kit/".length))
  mkdirSync(dirname(disk), { recursive: true })
  writeFileSync(disk, text + "\n")
  return [{ href, names: [], isGlobal: true }]
}

function hydrateFile(root) {
  const linked = join(root, "node_modules", "@plylang", "kit", "dist", "Client", "Hydrate.js")
  if (isFile(linked)) return linked
  const own = join(root, "dist", "Client", "Hydrate.js")
  return isFile(own) ? own : ""
}

export function copyStatic(root, assets) {
  if (typeof assets !== "string" || assets === "") return
  const from = join(resolve(root), "static")
  let found = false
  try {
    found = statSync(from).isDirectory()
  } catch {
    found = false
  }
  if (!found) return
  cpSync(from, join(resolve(assets), "static"), { recursive: true })
}

async function collectStyles(base) {
  const sheet = await import(cssSheetUrl(base))
  const entry = join(base, "worker.js")
  if (isFile(entry)) await import(pathToFileURL(entry).href)
  const dist = join(base, outDir(base))
  const files = []
  walkJs(dist, files)
  files.sort()
  const targets = cssDependents(files)
  for (const file of targets) {
    await import(pathToFileURL(file).href)
  }
  return sheet.allStyleText()
}

// Finds every JS module in dist/ that imports @plylang/css directly or transitively
// through local helpers (e.g. Picture/Theme factories), preserving deterministic order.
function cssDependents(files) {
  const byPath = new Map()
  const reverse = new Map()
  const seeds = []
  for (const file of files) {
    const abs = realFile(file)
    byPath.set(abs, file)
    reverse.set(abs, [])
  }
  for (const file of files) {
    const abs = realFile(file)
    const text = readFileSync(file, "utf8")
    if (text.includes('"@plylang/css"') || text.includes("'@plylang/css'") || text.includes('"@plylang/css/') || text.includes("'@plylang/css/")) {
      seeds.push(abs)
    }
    for (const spec of relativeImports(text)) {
      const target = realFile(resolve(dirname(file), spec))
      const list = reverse.get(target)
      if (list != null) list.push(abs)
    }
  }
  const visited = new Set(seeds)
  const queue = [...seeds]
  while (queue.length > 0) {
    const cur = queue.shift()
    for (const parent of reverse.get(cur) || []) {
      if (visited.has(parent)) continue
      visited.add(parent)
      queue.push(parent)
    }
  }
  return files.filter((file) => visited.has(realFile(file)))
}

function relativeImports(text) {
  const specs = []
  const re = /\b(?:import|export)\s+(?:[^'"]*?\s+from\s+)?["'](\.[^"']+)["']/g
  let m
  while ((m = re.exec(text)) !== null) {
    specs.push(m[1])
  }
  return specs
}

function cssSheetUrl(base) {
  const parent = pathToFileURL(join(base, "package.json")).href
  const entry = import.meta.resolve("@plylang/css", parent)
  const sheet = realpathSync(join(dirname(fileURLToPath(entry)), "Sheet.js"))
  return pathToFileURL(sheet).href
}

function walkJs(dir, out) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    if (entry.name === "assets" || entry.name === "_kit" || entry.name === "node_modules") continue
    const file = join(dir, entry.name)
    if (entry.isDirectory()) {
      walkJs(file, out)
      continue
    }
    if (!entry.isFile() || !entry.name.endsWith(".js")) continue
    if (entry.name === "server.js" || entry.name === "script.js") continue
    out.push(file)
  }
}

function realFile(file) {
  try {
    return realpathSync(file)
  } catch {
    return resolve(file)
  }
}

function kitName(url) {
  if (!url.startsWith("/_kit/") || !url.endsWith(".js")) return ""
  const name = url.slice("/_kit/".length, -3)
  if (name === "" || name.split("/").some((part) => part === "" || part === "." || part === "..")) return ""
  return name
}

function outDir(root) {
  let pkg
  try {
    pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
  } catch {
    return "dist"
  }
  const out = pkg && pkg.ply ? pkg.ply.out : ""
  return typeof out === "string" && out !== "" ? out : "dist"
}

function refuseNode(dir) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const file = join(dir, entry.name)
    if (entry.isDirectory()) {
      refuseNode(file)
      continue
    }
    if (!entry.isFile() || !entry.name.endsWith(".js")) continue
    const text = readFileSync(file, "utf8")
    if (text.includes('from "node:') || text.includes("from 'node:") || text.includes('import("node:') || text.includes("import('node:")) {
      fail(file + " imports node:")
    }
  }
}

function isFile(file) {
  try {
    return statSync(file).isFile()
  } catch {
    return false
  }
}

function fail(message) {
  throw new Error("clientBuild: " + message)
}
