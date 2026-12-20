import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { Just, Nothing } from "@plylang/maybe"

export function rawWriteUtf8(path, text) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

export function rawReadUtf8(path) {
  try {
    return Just(readFileSync(path, "utf8"))
  } catch {
    return Nothing
  }
}
