import { accum, runNow } from "@plylang/reactive"
import { mapBehavior } from "@plylang/reactive/Behavior"
import { clicked } from "@plylang/dom"
import { button, span, text, child } from "@plylang/dom/Html"
import { staticTextNode, liveTextNode, behaviorTextJust } from "@plylang/dom/Core/Element"
import { island } from "../../dist/Html/Island.js"

const textStr = { textNode: staticTextNode }
const textBehStr = { textNode: (b) => behaviorTextJust({ behaviorTextNode: liveTextNode }, b) }

export function view(initial) {
  const btn = text(textStr, button(), "Pull")
  const count = runNow(accum(clicked(btn), initial, (_ev, n) => n + 1))
  const label = text(textBehStr, span(), mapBehavior(count, String))
  const root = child(child(span(), btn), label)
  return island(initial, root, "Island/Counter")
}
