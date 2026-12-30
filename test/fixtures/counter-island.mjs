// Pure client island module: no @plylang/kit import, no `view` naming convention, no path strings.
import { accum, runNow } from "@plylang/reactive"
import { mapBehavior } from "@plylang/reactive/Behavior"
import { out, withOut, text, child } from "@plylang/dom"
import { button, span } from "@plylang/dom/Html"
import { onClick } from "@plylang/dom/Event"
import { staticTextNode, liveTextNode, behaviorTextJust } from "@plylang/dom/Core/Element"
import { addSingleChild } from "@plylang/dom/Core/Combine"

const textStr = { textNode: staticTextNode }
const textBehStr = { textNode: (b) => behaviorTextJust({ behaviorTextNode: liveTextNode }, b) }
const childHtml = { appendChild: addSingleChild }
const emitUnit = { emit: withOut }

export function innerLabel(count) {
  return text(textBehStr, span(), mapBehavior(count, String))
}

export function normalizeInitial(n) {
  return n
}

export function counter(initial) {
  const btn = onClick(emitUnit, text(textStr, button(), "Pull"), () => undefined)
  const count = runNow(accum(out(btn), initial, (_ev, n) => n + 1))
  const label = innerLabel(count)
  return child(childHtml, child(childHtml, span(), btn), label)
}
