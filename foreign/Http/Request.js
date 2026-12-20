import { Just, Nothing } from "@plylang/maybe"

const empty = Object.freeze(Object.create(null))

export function emptyBindings() {
  return empty
}

export function binding(bindings, name) {
  if (!bindings || typeof bindings !== "object") return Nothing
  const value = bindings[name]
  return typeof value === "string" && value !== "" ? Just(value) : Nothing
}

export function hasBinding(bindings, name) {
  return Boolean(bindings && typeof bindings === "object" && bindings[name] != null)
}
