import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto"

export function rawHmacSha256(secret, value) {
  return createHmac("sha256", String(secret)).update(String(value)).digest("base64url")
}

export function sha256Base64(text) {
  return createHash("sha256").update(String(text)).digest("base64")
}

export function sha256Base64Url(text) {
  return createHash("sha256").update(String(text)).digest("base64url")
}

export function rawRandomBytesBase64Url(size) {
  return randomBytes(size).toString("base64url")
}

export function timingEqual(left, right) {
  const a = Buffer.from(String(left))
  const b = Buffer.from(String(right))
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}
