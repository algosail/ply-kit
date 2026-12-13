import { readFileSync, statSync } from "node:fs"
import { resolve, sep } from "node:path"
import { Just, Nothing } from "@plylang/maybe"

export function statRead(dir, name) {
  if (name.includes("\0")) return Nothing
  const root = resolve(dir)
  const closed = root.endsWith(sep) ? root : root + sep
  const target = resolve(closed, name)
  if (target !== root && !target.startsWith(closed)) return Nothing
  try {
    const info = statSync(target)
    if (!info.isFile()) return Nothing
    const when = info.mtime ? info.mtime.getTime() : 0
    return Just({
      $$tag: "Read",
      etag: `W/"${info.size.toString(16)}-${when.toString(16)}"`,
      bytes: readFileSync(target),
    })
  } catch {
    return Nothing
  }
}
