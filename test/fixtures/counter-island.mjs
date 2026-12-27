// Pure client island module: no @plylang/kit import, no `view` naming convention, no path strings.
import { accum, runNow } from "@plylang/reactive"
import { mapBehavior } from "@plylang/reactive/Behavior"
import { clicked } from "@plylang/dom"
import { button, span, text, child } from "@plylang/dom/Html"
import { staticTextNode, liveTextNode, behaviorTextJust } from "@plylang/dom/Core/Element"

const textStr = { textNode: staticTextNode }
const textBehStr = { textNode: (b) => behaviorTextJust({ behaviorTextNode: liveTextNode }, b) }

export function innerLabel(count) {
  return text(textBehStr, span(), mapBehavior(count, String))
}

export function normalizeInitial(n) {
  return n
}

export function counter(initial) {
  const btn = text(textStr, button(), "Pull")
  const count = runNow(accum(clicked(btn), initial, (_ev, n) => n + 1))
  const label = innerLabel(count)
  return child(child(span(), btn), label)
}
