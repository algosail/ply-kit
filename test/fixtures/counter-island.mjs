import { accum, runNow } from "@plylang/reactive"
import { mapBehavior } from "@plylang/reactive/Behavior"
import { clicked, liveText } from "@plylang/dom"
import { button, span, text, child } from "@plylang/dom/Html"
import { island } from "../../dist/Html/Island.js"

export function view(initial) {
  const btn = text(button(), "Pull")
  const count = runNow(accum(clicked(btn), initial, (_ev, n) => n + 1))
  const label = liveText(span(), mapBehavior(count, String))
  const root = child(child(span(), btn), label)
  return island(initial, root, "Island/Counter")
}
