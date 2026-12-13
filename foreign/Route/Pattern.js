export function decodeSegment(part) {
  try {
    return decodeURIComponent(part)
  } catch {
    return part
  }
}

export function encodePart(part) {
  return encodeURIComponent(part)
}

export function encodeUri(text) {
  return encodeURI(text)
}
