// The attribute is one JSON object. data is the value the island starts from.

export function propsText(data, url) {
  return JSON.stringify({ url, data })
}
