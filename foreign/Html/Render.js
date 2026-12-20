// Reads build-time globals injected on globalThis; formatting and CSP hashing live in Render.ply.
import { Just, Nothing } from "@plylang/maybe"

export function kitMap() {
  const map = globalThis.__kitMap
  return typeof map === "string" && map !== "" ? Just(map) : Nothing
}

export function styleRows() {
  const list = globalThis.__kitCss
  if (!Array.isArray(list)) return Nothing
  const rows = []
  for (const row of list) {
    if (row == null || typeof row.href !== "string" || row.href === "") continue
    if (row.isGlobal === true) {
      rows.push({ $$tag: "GlobalCss", value: row.href })
    } else {
      const names = Array.isArray(row.names)
        ? row.names.filter((name) => typeof name === "string" && name !== "")
        : []
      rows.push({ $$tag: "ScopedCss", href: row.href, names })
    }
  }
  return Just(rows)
}
