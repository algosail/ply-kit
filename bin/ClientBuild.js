// Writes the worker script and one minified browser script per island.
// kit build calls these after plylang build. kit dev does not.

import { cpSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs"
import { join, resolve } from "node:path"
import { build } from "esbuild"
import { discover } from "./Prepare.js"
import { islandServerPlugin } from "./IslandPlugin.js"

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
    external: ["node:*"],
    legalComments: "none",
    minify: true,
    logLevel: "warning",
    metafile: true,
  })
  refuseNode(kitDir)
  return built.metafile ?? null
}

// Shared server esbuild options for both `kit build` and `kit dev`.
export function serverBuildOptions(root, outfile, css, extraDefine) {
  const base = resolve(root)
  const entry = join(base, "worker.js")
  if (!isFile(entry)) return null
  const out = outDir(base)
  const define = { "globalThis.__kitServer": "true" }
  if (Array.isArray(css)) define["globalThis.__kitCss"] = JSON.stringify(css)
  if (extraDefine && typeof extraDefine === "object") Object.assign(define, extraDefine)
  return {
    absWorkingDir: base,
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    legalComments: "none",
    external: ["node:*", "cloudflare:*"],
    define,
    plugins: [islandServerPlugin(base, out)],
    logLevel: "warning",
  }
}

// One script for worker.js. node: stays an import. An application without worker.js writes nothing.
// css is the optional static CSS manifest; when null, pages emit per-page priority-sorted inline <style> tags.
export async function shakeServer(root, css) {
  const base = resolve(root)
  const options = serverBuildOptions(base, join(base, outDir(base), "server.js"), css)
  if (options == null) return
  await build(options)
}

// Hook retained for optional future static CSS extraction; pure @plylang/css emits per-page SSR <style> tags.
export async function sealStyles(_root, _metafile, _assets) {
  return null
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
