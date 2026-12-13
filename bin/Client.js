// The address of a compiled file. A URL that already starts with /_kit/ stays.
// A file under the application directory is /_kit/app/. A file in an @plylang package is /_kit/pkg/<name>/.

import { readFileSync } from "node:fs"
import { dirname, relative, resolve, sep } from "node:path"

export function clientHref(root, file) {
  return hrefFor(root, file)
}

const CLIMB = new Set([".", ".."])

function usable(name) {
  if (name === "" || name.includes("\0") || name.includes("\\")) return false
  return name.split("/").every((part) => !CLIMB.has(part))
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"))
  } catch {
    return null
  }
}

function packageAt(dir) {
  const pkg = readJson(resolve(dir, "package.json"))
  if (!pkg || typeof pkg.name !== "string" || !pkg.name.startsWith("@plylang/")) return null
  return { root: dir, name: pkg.name.slice("@plylang/".length) }
}

function owning(file) {
  let dir = dirname(file)
  while (true) {
    const found = packageAt(dir)
    if (found) return found
    const parent = dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

function appHref(root, file) {
  const base = resolve(root)
  const target = resolve(file)
  const closed = base.endsWith(sep) ? base : base + sep
  if (target !== base && !target.startsWith(closed)) return ""
  const rest = relative(base, target).split(sep).join("/")
  if (!usable(rest)) return ""
  return `/_kit/app/${rest}`
}

function publicFile(file) {
  const found = owning(file)
  if (!found) return null
  const rest = relative(found.root, file).split(sep).join("/")
  if (!usable(rest)) return null
  return `/_kit/pkg/${found.name}/${rest}`
}

function hrefFor(root, file) {
  if (typeof file !== "string" || file === "") return ""
  if (file.startsWith("/_kit/")) return file
  const packed = `${sep}node_modules${sep}@plylang${sep}`
  if (file.includes(packed)) return publicFile(file) ?? ""
  if (typeof root === "string" && root !== "") {
    const under = appHref(root, file)
    if (under !== "") return under
  }
  return publicFile(file) ?? ""
}
