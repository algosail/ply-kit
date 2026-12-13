const empty = Object.freeze(Object.create(null))

export function emptyBindings() {
  return empty
}

export function bindingStr(bindings, name) {
  if (!bindings || typeof bindings !== "object") return ""
  const value = bindings[name]
  return typeof value === "string" ? value : ""
}

export function hasBinding(bindings, name) {
  return Boolean(bindings && typeof bindings === "object" && bindings[name] != null)
}
