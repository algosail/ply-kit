#!/usr/bin/env node
// kit build writes the modules, the client chunks, their CSS, and dist/server.js.
// kit dev watches the modules and leaves the page on style tags. It does not bundle.

import { spawn, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { dirname, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { context as esbuildContext } from "esbuild"
import { sealApp, sealStyles, shakeServer, serverBuildOptions, copyStatic } from "./ClientBuild.js"

const usage = "kit build [--app Module] [--assets dir]\nkit dev [--app Module] [--assets dir]"

const args = process.argv.slice(2)
if (args.length === 0 || args[0] === "--help") {
  process.stderr.write(usage + "\n")
  process.exit(args[0] === "--help" ? 0 : 1)
}
const command = args[0]
if (command !== "build" && command !== "dev") fail(usage)

const chosen = flags(args.slice(1))
const ply = plyOf()
const app = chosen.app ?? text(ply.app) ?? text(ply.entry) ?? "Press"
const assets = chosen.assets ?? text(ply.assets) ?? "dist/assets"
const root = process.cwd()

if (command === "dev") {
  await devResident(root, ply)
} else {
  const built = spawnSync(plylangCommand(), ["build"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  })
  if (built.error != null) fail("plylang build: " + built.error.message)
  if (built.status !== 0) process.exit(built.status ?? 1)
  rmSync(resolve(root, text(ply.out) ?? "dist", "script.js"), { force: true })

  const dir = assets === "" ? "" : resolve(root, assets)
  const meta = await sealApp(root, app, dir)
  const css = await sealStyles(root, meta, dir)
  await shakeServer(root, css)
  copyStatic(root, dir)
}

// Prefer an optimized binary. The checkout debug build accepts --watch and
// is several times slower on each save, so it is only the last resort.
// A release build in the checkout wins when it already knows --watch.
// Otherwise the plylang on PATH is the published native binary.
function plylangCommand() {
  if (process.env.PLYLANG_BIN && existsSync(process.env.PLYLANG_BIN)) return process.env.PLYLANG_BIN
  const target = resolve(fileURLToPath(new URL("../../plylang/target/", import.meta.url)))
  const release = resolve(target, "release", "plylang")
  if (acceptsWatch(release)) return release
  if (acceptsWatch("plylang")) return "plylang"
  const debug = resolve(target, "debug", "plylang")
  if (acceptsWatch(debug)) return debug
  return "plylang"
}

function acceptsWatch(file) {
  if (file !== "plylang" && !existsSync(file)) return false
  const help = spawnSync(file, ["--help"], { encoding: "utf8" })
  if (help.error != null || help.status !== 0) return false
  return `${help.stdout ?? ""}\n${help.stderr ?? ""}`.includes("--watch")
}

async function devResident(root, ply) {
  const imports = devAssets(root, ply)
  const mapText = JSON.stringify({ imports })
  // The published config has a build command. Wrangler then rebuilds the worker
  // from scratch on every save and restarts the local server. Dev omits that
  // command, so esbuild watches the modules the worker already imports.
  const configPath = devConfig(root)
  const detached = process.platform !== "win32"
  const plylang = spawn(plylangCommand(), ["build", "--watch"], {
    cwd: root,
    stdio: ["ignore", "pipe", "inherit"],
    shell: process.platform === "win32",
    detached,
  })
  plylang.on("error", (error) => fail("plylang build --watch: " + error.message))
  const ready = await waitWatching(plylang)
  if (!ready) {
    signalTree(plylang, "SIGTERM")
    rmSync(configPath, { force: true })
    process.exit(plylang.exitCode ?? 1)
  }

  const devServerPath = resolve(root, ".dev-server.js")
  const serverOpts = serverBuildOptions(root, devServerPath, null, {
    "globalThis.__kitMap": JSON.stringify(mapText),
  })
  let serverWatcher = null
  let wranglerEntry = "worker.js"
  if (serverOpts != null) {
    serverWatcher = await esbuildContext(serverOpts)
    await serverWatcher.rebuild()
    await serverWatcher.watch()
    wranglerEntry = ".dev-server.js"
  }

  const wrangler = spawn(
    "wrangler",
    [
      "dev",
      wranglerEntry,
      "--config",
      configPath,
      "--live-reload",
      "--assets",
      ".dev-assets",
      "--define",
      `globalThis.__kitMap:${JSON.stringify(mapText)}`,
    ],
    {
      cwd: root,
      stdio: "inherit",
      env: { ...process.env, KIT_RESIDENT: "1" },
      shell: process.platform === "win32",
      detached,
    },
  )
  wrangler.on("error", (error) => fail("wrangler dev: " + error.message))

  let closed = false
  const shutdown = (code) => {
    if (closed) return
    closed = true
    if (serverWatcher != null) {
      serverWatcher.dispose().catch(() => {})
      serverWatcher = null
    }
    signalTree(plylang, "SIGTERM")
    signalTree(wrangler, "SIGTERM")
    const gone = (child) => child.exitCode != null || child.signalCode != null
    const finish = () => {
      clearTimeout(timer)
      rmSync(configPath, { force: true })
      rmSync(devServerPath, { force: true })
      process.exit(code)
    }
    const timer = setTimeout(() => {
      signalTree(plylang, "SIGKILL")
      signalTree(wrangler, "SIGKILL")
      setTimeout(finish, 200)
    }, 1000)
    const check = () => {
      if (gone(plylang) && gone(wrangler)) finish()
    }
    plylang.on("exit", check)
    wrangler.on("exit", check)
    check()
  }
  plylang.on("exit", (code) => shutdown(code ?? 1))
  wrangler.on("exit", (code) => shutdown(code ?? 0))
  process.on("SIGINT", () => shutdown(130))
  process.on("SIGTERM", () => shutdown(143))
  process.on("SIGHUP", () => shutdown(129))
}

// A detached child is its own process group, workerd included.
// Killing the pid alone leaves workerd running after wrangler has gone.
function signalTree(child, signal) {
  if (child.pid == null || child.exitCode != null || child.signalCode != null) return
  if (process.platform !== "win32") {
    try {
      process.kill(-child.pid, signal)
      return
    } catch {
      // The group is already gone.
    }
  }
  try {
    child.kill(signal)
  } catch {
    // The process is already gone.
  }
}

function stripJsonc(source) {
  let out = ""
  let i = 0
  let inStr = false
  while (i < source.length) {
    const ch = source[i]
    const next = source[i + 1]
    if (inStr) {
      out += ch
      if (ch === "\\" && i + 1 < source.length) {
        out += next
        i += 2
        continue
      }
      if (ch === '"') inStr = false
      i += 1
      continue
    }
    if (ch === '"') {
      inStr = true
      out += ch
      i += 1
      continue
    }
    if (ch === "/" && next === "/") {
      i += 2
      while (i < source.length && source[i] !== "\n") i += 1
      continue
    }
    if (ch === "/" && next === "*") {
      i += 2
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) i += 1
      i += 2
      continue
    }
    out += ch
    i += 1
  }
  return out.replace(/,\s*([}\]])/g, "$1")
}

function devConfig(root) {
  const source = resolve(root, "wrangler.jsonc")
  if (!existsSync(source)) fail("wrangler.jsonc is missing")
  const stripped = stripJsonc(readFileSync(source, "utf8"))
  let config
  try {
    config = JSON.parse(stripped)
  } catch (error) {
    fail("wrangler.jsonc: " + error.message)
  }
  delete config.build
  const path = resolve(root, ".dev-wrangler.json")
  writeFileSync(path, JSON.stringify(config))
  return path
}

function waitWatching(child) {
  return new Promise((done) => {
    let buffer = ""
    let settled = false
    const finish = (ok) => {
      if (settled) return
      settled = true
      child.stdout.off("data", onData)
      done(ok)
    }
    const onData = (chunk) => {
      buffer += chunk.toString()
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() ?? ""
      for (const line of lines) {
        if (line === "watching") {
          process.stdout.write("watching\n")
          child.stdout.off("data", onData)
          if (buffer !== "") process.stdout.write(buffer)
          child.stdout.pipe(process.stdout)
          finish(true)
          return
        }
        process.stdout.write(line + "\n")
      }
    }
    child.stdout.on("data", onData)
    child.on("exit", () => finish(false))
  })
}

function devAssets(root, ply) {
  const linkRoot = resolve(root, ".dev-assets")
  rmSync(linkRoot, { recursive: true, force: true })
  linkDir(resolve(root, text(ply.out) ?? "dist"), resolve(linkRoot, "_kit/app/dist"))
  const foreign = resolve(root, text(ply.foreign) ?? "foreign")
  if (existsSync(foreign)) linkDir(foreign, resolve(linkRoot, "_kit/app/foreign"))
  const staticDir = resolve(root, "static")
  if (existsSync(staticDir)) linkDir(staticDir, resolve(linkRoot, "static"))

  const imports = {}
  const visited = new Set()
  const queue = []
  const enqueueDeps = (dir) => {
    const deps = readPackage(dir).dependencies
    if (deps == null || typeof deps !== "object") return
    for (const name of Object.keys(deps)) {
      if (!name.startsWith("@plylang/") || visited.has(name)) continue
      const pkgRoot = installedPackage(dir, name) ?? installedPackage(root, name)
      if (pkgRoot == null) continue
      visited.add(name)
      queue.push({ name, pkgRoot })
    }
  }
  enqueueDeps(root)
  while (queue.length > 0) {
    const { name, pkgRoot } = queue.shift()
    const short = name.slice("@plylang/".length)
    // dist and foreign only. The package root also holds node_modules, and
    // wrangler follows a link to that root until esbuild can no longer spawn.
    const pkgDist = resolve(pkgRoot, text(readPackage(pkgRoot).ply?.out) ?? "dist")
    if (existsSync(pkgDist)) linkDir(pkgDist, resolve(linkRoot, "_kit/pkg", short, "dist"))
    const pkgForeign = resolve(pkgRoot, text(readPackage(pkgRoot).ply?.foreign) ?? "foreign")
    if (existsSync(pkgForeign)) linkDir(pkgForeign, resolve(linkRoot, "_kit/pkg", short, "foreign"))
    Object.assign(imports, exportImports(pkgRoot, name, short))
    enqueueDeps(pkgRoot)
  }
  return imports
}

function linkDir(target, path) {
  mkdirSync(dirname(path), { recursive: true })
  const real = realpathSync(target)
  symlinkSync(relative(dirname(path), real), path, "dir")
}

function installedPackage(root, name) {
  const dir = resolve(root, "node_modules", ...name.split("/"))
  if (!existsSync(resolve(dir, "package.json"))) return null
  return realpathSync(dir)
}

function exportImports(pkgRoot, name, short) {
  const exp = readPackage(pkgRoot).exports
  const imports = {}
  if (exp == null || typeof exp !== "object" || Array.isArray(exp)) return imports
  for (const [key, value] of Object.entries(exp)) {
    if (key.includes("*")) continue
    const file = importTarget(value)
    if (file == null || file.includes("*") || !file.endsWith(".js")) continue
    const spec = specifier(name, key)
    if (spec == null) continue
    imports[spec] = `/_kit/pkg/${short}/${file.replace(/^\.\//, "")}`
  }
  return imports
}

function specifier(name, key) {
  if (key === ".") return name
  if (key.startsWith("./")) return name + key.slice(1)
  return null
}

function importTarget(value) {
  if (typeof value === "string") return value
  if (value == null || typeof value !== "object") return null
  if (typeof value.import === "string") return value.import
  const nested = value.import
  if (nested != null && typeof nested === "object" && typeof nested.default === "string") {
    return nested.default
  }
  return null
}

function readPackage(dir) {
  try {
    const pkg = JSON.parse(readFileSync(resolve(dir, "package.json"), "utf8"))
    return pkg != null && typeof pkg === "object" ? pkg : {}
  } catch {
    return {}
  }
}

function flags(rest) {
  const out = {}
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]
    if (arg !== "--app" && arg !== "--assets") fail(usage)
    const value = rest[++i]
    if (typeof value !== "string" || value.startsWith("-")) fail(usage)
    out[arg.slice(2)] = value
  }
  return out
}

function plyOf() {
  const ply = readPackage(process.cwd()).ply
  return ply != null && typeof ply === "object" ? ply : {}
}

function text(value) {
  return typeof value === "string" ? value : null
}

function fail(message) {
  process.stderr.write(message + "\n")
  process.exit(1)
}
