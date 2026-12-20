import { Just, Nothing } from "@plylang/maybe"
import { Entry } from "@plylang/map"

export function jsonFromStr(text) {
  try {
    return Just(JSON.parse(text))
  } catch {
    return Nothing
  }
}

export function strFromJson(value) {
  return JSON.stringify(value)
}

export function emptyJson() {
  return {}
}

export function strJson(text) {
  return text
}

export function numJson(value) {
  return value
}

export function boolJson(value) {
  return value
}

export function nullJson() {
  return null
}

function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function atJson(value, key) {
  if (record(value) && Object.hasOwn(value, key)) return Just(value[key])
  return Nothing
}

export function strOfJson(value) {
  return typeof value === "string" ? Just(value) : Nothing
}

export function numOfJson(value) {
  return typeof value === "number" ? Just(value) : Nothing
}

export function boolOfJson(value) {
  return typeof value === "boolean" ? Just(value) : Nothing
}

export function isNullJson(value) {
  return value === null
}

export function insertJson(value, key, item) {
  const base = record(value) ? value : {}
  return { ...base, [key]: item }
}

export function arrayJson(items) {
  return items
}

export function arrayOfJson(value) {
  return Array.isArray(value) ? value.slice() : []
}

export function maybeArrayOfJson(value) {
  return Array.isArray(value) ? Just(value.slice()) : Nothing
}

export function maybeObjOfJson(value) {
  return record(value) ? Just(value) : Nothing
}

export function entriesOfJson(value) {
  if (!record(value)) return []
  return Object.keys(value).map((key) => Entry(key, value[key]))
}
