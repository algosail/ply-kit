// Tracks the outermost Html-returning call into src/Island/ during SSR and
// serializes its module URL, export name, and arguments into data-props.

function assertSerializable(value, path) {
  if (value === null || value === undefined) return
  const t = typeof value
  if (t === "boolean" || t === "number" || t === "string") return
  if (t === "function" || t === "symbol") {
    throw new Error(`island: non-serializable ${t} in props at ${path}`)
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertSerializable(value[i], `${path}[${i}]`)
    }
    return
  }
  if (t === "object") {
    for (const key of Object.keys(value)) {
      assertSerializable(value[key], `${path}.${key}`)
    }
  }
}

export function runIsland(props, renderFn, markRoot) {
  const prev = globalThis.__kitTrack
  let hit = null
  let pending = false

  globalThis.__kitTrack = (mod, fn, args, orig) => {
    if (hit !== null || pending) return orig(...args)
    pending = true
    let result
    try {
      result = orig(...args)
    } finally {
      pending = false
    }
    if (result != null && result.$$tag === "Html") {
      hit = { mod, fn, args }
    }
    return result
  }

  let html
  try {
    html = renderFn(props)
  } finally {
    globalThis.__kitTrack = prev
  }

  if (hit === null) {
    if (globalThis.__kitServer === true) {
      throw new Error(
        "island: quotation did not call any exported Html function from src/Island/"
      )
    }
    return html
  }

  const label = `${hit.mod}#${hit.fn}`
  assertSerializable(hit.args, label)
  const url = `/_kit/app/dist/${hit.mod}.js`
  const propsJson = JSON.stringify({ url, fn: hit.fn, args: hit.args })
  return markRoot(html, propsJson, label)
}
