import { accum, runNow } from "@plylang/reactive"
import { mapBehavior } from "@plylang/reactive/Behavior"
import { clicked, liveText, component } from "@plylang/dom"
import { button, span, text } from "@plylang/dom/Html"
import { attrComponent, childHtml } from "@plylang/dom/Core/Component"
import { island } from "../../dist/Html/Island.js"

const unitSemigroup = { concat: () => undefined }
const unitMonoid = { empty: () => undefined, Semigroup: unitSemigroup }
const hasAttrComponent = { attr: attrComponent }

export function view(initial) {
  const built = component(unitMonoid, unitSemigroup, initial, (start) => {
    const btn = text(button(), "Pull")
    const count = runNow(accum(clicked(btn), start, (_ev, n) => n + 1))
    const label = liveText(span(), mapBehavior(count, String))
    const root = childHtml(childHtml(span(), btn), label)
    return [undefined, root]
  })
  return island(hasAttrComponent, initial, built, "Island/Counter")
}
