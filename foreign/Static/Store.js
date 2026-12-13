import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"

export function writeUtf8(path, text) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

export function readUtf8(path) {
  try {
    return readFileSync(path, "utf8")
  } catch {
    return ""
  }
}
