// Finds island modules under src/Island/. The client build bundles their JavaScript.

import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { clientHref } from "./Client.js"

export function discover(appRoot, moduleName) {
  if (typeof moduleName !== "string" || moduleName === "" || !stays(moduleName)) {
    fail("pass the application module")
  }
  const root = realpathSync(appRoot)
  const start = join(root, plySource(root), moduleName + ".ply")
  if (!isFile(start)) fail("no module " + moduleName)
  const rows = []
  for (const file of islandFiles(root)) {
    const mod = moduleOf(root, file)
    if (mod !== "") rows.push(locate(root, mod))
  }
  return rows.sort((a, b) => (a.module < b.module ? -1 : a.module > b.module ? 1 : 0))
}

function islandFiles(appRoot) {
  const dir = join(appRoot, plySource(appRoot), "Island")
  const out = []
  const visit = (current) => {
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const file = join(current, entry.name)
      if (entry.isDirectory()) visit(file)
      else if (entry.isFile() && entry.name.endsWith(".ply")) out.push(realpathSync(file))
    }
  }
  visit(dir)
  return out
}

function locate(appRoot, moduleName) {
  const js = join(appRoot, plyOut(appRoot), moduleName + ".js")
  const url = clientHref(appRoot, js)
  if (!url.startsWith("/_kit/")) fail(moduleName + " has no /_kit/ url")
  return {
    name: "view",
    module: moduleName,
    owner: appRoot,
    js,
    url,
    kind: "view",
  }
}

function moduleOf(root, plyFile) {
  const rel = relative(join(root, plySource(root)), plyFile).split(sep).join("/")
  if (!rel.endsWith(".ply") || !stays(rel.slice(0, -4))) return ""
  return rel.slice(0, -4)
}

function readPkg(root) {
  try {
    return JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
  } catch {
    return null
  }
}

function plyField(root, field, fallback) {
  const pkg = readPkg(root)
  const value = pkg && pkg.ply && pkg.ply[field]
  if (typeof value !== "string" || value === "") return fallback
  return trimRel(value)
}

function plySource(root) {
  return plyField(root, "source", "src")
}

function plyOut(root) {
  return plyField(root, "out", "dist")
}

function stays(rel) {
  if (rel === "") return false
  return rel.split("/").every((part) => part !== "" && part !== "." && part !== "..")
}

function trimRel(text) {
  let out = text
  while (out.startsWith("./")) out = out.slice(2)
  while (out.startsWith("/")) out = out.slice(1)
  while (out.endsWith("/")) out = out.slice(0, -1)
  return out === "" ? "dist" : out
}

function isFile(file) {
  try {
    return statSync(file).isFile()
  } catch {
    return false
  }
}

function fail(message) {
  throw new Error("prepare: " + message)
}
