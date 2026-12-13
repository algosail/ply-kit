// Listeners of one open SSE channel. publishEvent writes formatted SSE text.
// attach is called by the host. A closed response drops its listener.

const listeners = new WeakMap()

export function newChannelId() {
  const channelId = {}
  listeners.set(channelId, new Set())
  return channelId
}

export function publishEvent(channelId, text) {
  const set = listeners.get(channelId)
  if (set == null) return
  const line = String(text)
  for (const write of set) {
    try {
      write(line)
    } catch {
      set.delete(write)
    }
  }
}

export function attach(channelId, write) {
  const set = listeners.get(channelId)
  if (set == null) return () => {}
  set.add(write)
  return () => {
    set.delete(write)
  }
}
