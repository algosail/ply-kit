// Writes the worker script, one minified browser script per island, and one CSS file per chunk.
// kit build calls these after plylang build. kit dev does not.

import { createHash } from "node:crypto"
import { cpSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative, resolve, sep } from "node:path"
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
    plugins: [browserCssPlugin(base)],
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

// Rules published while the compiled modules load, written next to the chunk that holds the module.
// A module the browser bundle does not contain gets its own file under css/.
export async function sealStyles(root, metafile, assets) {
  if (typeof assets !== "string" || assets === "") return null
  const base = resolve(root)
  const kitDir = resolve(assets, "_kit")
  const rows = await collectStyles(base)
  if (rows.length === 0) return []
  const inputs = chunkInputs(metafile, base, kitDir)
  const groups = new Map()
  for (const row of rows) {
    if (row.file === "") fail("a style rule has no source file")
    const file = realFile(row.file)
    const hit = inputs.get(file)
    const key = hit != null ? hit.href : `server:${file}`
    let group = groups.get(key)
    if (group == null) {
      group = { hit, file, rules: [], names: [], seen: new Set(), isGlobal: false }
      groups.set(key, group)
    }
    if (row.name !== "" && group.seen.has(row.name)) continue
    if (row.name !== "") {
      group.seen.add(row.name)
      group.names.push(row.name)
    }
    group.rules.push(row.text)
    if (row.isGlobal) group.isGlobal = true
  }
  const manifest = []
  for (const group of groups.values()) {
    const text = group.rules.join("\n") + "\n"
    const href = group.hit != null ? group.hit.href : serverHref(base, group.file, text)
    const disk = join(kitDir, href.slice("/_kit/".length))
    mkdirSync(dirname(disk), { recursive: true })
    writeFileSync(disk, text)
    manifest.push({ href, names: group.names, isGlobal: group.isGlobal })
  }
  return manifest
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
  return JSON.parse(sheet.stylesJson())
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

function browserCssPlugin(base) {
  let distSheet = ""
  let browserSheet = ""
  try {
    const parent = pathToFileURL(join(base, "package.json")).href
    const entry = import.meta.resolve("@plylang/css", parent)
    const pkgRoot = dirname(dirname(realpathSync(fileURLToPath(entry))))
    const cand = join(pkgRoot, "foreign", "SheetBrowser.js")
    if (isFile(cand)) {
      distSheet = realpathSync(join(pkgRoot, "dist", "Sheet.js"))
      browserSheet = realpathSync(cand)
    }
  } catch {
    // @plylang/css not installed in this app
  }
  return {
    name: "ply-css-browser",
    setup(build) {
      if (distSheet === "" || browserSheet === "") return
      build.onResolve({ filter: /(?:Sheet(?:\.js)?$|@plylang\/css\/Sheet$)/ }, (args) => {
        if (args.path === "@plylang/css/Sheet") return { path: browserSheet }
        if (!args.resolveDir) return null
        const resolved = realFile(resolve(args.resolveDir, args.path))
        if (resolved === distSheet) return { path: browserSheet }
        return null
      })
    },
  }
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

function chunkInputs(metafile, base, kitDir) {
  const map = new Map()
  const outputs = metafile == null ? null : metafile.outputs
  if (outputs == null) return map
  for (const [out, info] of Object.entries(outputs)) {
    if (!out.endsWith(".js")) continue
    const absOut = resolve(base, out)
    const relOut = relative(kitDir, absOut)
    if (relOut.startsWith("..") || relOut === "") continue
    const href = "/_kit/" + relOut.split(sep).join("/").replace(/\.js$/, ".css")
    for (const [input, part] of Object.entries(info.inputs || {})) {
      let absIn
      try {
        absIn = realpathSync(resolve(base, input))
      } catch {
        continue
      }
      const bytes = part != null && typeof part.bytesInOutput === "number" ? part.bytesInOutput : 0
      const prev = map.get(absIn)
      if (prev == null || bytes > prev.bytes) map.set(absIn, { href, bytes })
    }
  }
  return map
}

function serverHref(base, file, text) {
  const stamp = createHash("sha256").update(text).digest("base64url").slice(0, 8)
  return `/_kit/css/${cssRel(base, file)}-${stamp}.css`
}

function cssRel(base, file) {
  const rel = relative(base, file).split(sep).join("/")
  const bare = rel.replace(/^dist\//, "").replace(/\.js$/, "")
  const parts = bare.split("/")
  const safe = /^[\w./-]+$/.test(bare) && parts.every((part) => part !== "" && part !== "." && part !== "..")
  if (!safe || rel.startsWith("..") || rel.includes("node_modules/")) {
    return "pkg-" + createHash("sha256").update(file).digest("base64url").slice(0, 10)
  }
  return bare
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
