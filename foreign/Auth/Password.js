const ROUNDS = 40000
const SALT_BYTES = 16
const BITS = 256

const text = new TextEncoder()

function pad(said) {
  return said + "=".repeat((4 - (said.length % 4)) % 4)
}

function bytesOf(said) {
  const raw = atob(pad(String(said).replaceAll("-", "+").replaceAll("_", "/")))
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i)
  return out
}

function owned(view) {
  const buffer = new ArrayBuffer(view.byteLength)
  new Uint8Array(buffer).set(view)
  return buffer
}

function base64Url(buffer) {
  const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer
  let raw = ""
  for (const bite of bytes) raw += String.fromCharCode(bite)
  return btoa(raw).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")
}

async function keyFrom(password) {
  return crypto.subtle.importKey(
    "raw",
    owned(text.encode(password)),
    "PBKDF2",
    false,
    ["deriveBits"],
  )
}

async function bits(key, salt, rounds) {
  return crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: owned(salt), iterations: rounds },
    key,
    BITS,
  )
}

function timingEqual(left, right) {
  if (typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(left, right)
  }
  let diff = left.byteLength ^ right.byteLength
  const n = Math.min(left.byteLength, right.byteLength)
  for (let i = 0; i < n; i += 1) diff |= left[i] ^ right[i]
  return diff === 0
}

export function dummyHashJson() {
  return {
    salt: base64Url(new Uint8Array(SALT_BYTES)),
    hash: base64Url(new Uint8Array(BITS / 8)),
    rounds: ROUNDS,
  }
}

export async function hashPasswordPromise(password) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const key = await keyFrom(String(password))
  const hash = await bits(key, salt, ROUNDS)
  return { salt: base64Url(salt), hash: base64Url(hash), rounds: ROUNDS }
}

export async function verifyPasswordPromise(password, salt, hash, rounds) {
  const key = await keyFrom(String(password))
  const got = new Uint8Array(await bits(key, bytesOf(salt), Number(rounds)))
  const expected = bytesOf(hash)
  if (expected.byteLength !== got.byteLength) return false
  return timingEqual(expected, got)
}
