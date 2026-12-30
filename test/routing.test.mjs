import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { Just, Nothing } from "@plylang/maybe"
import { text as textNode } from "@plylang/dom"
import { p } from "@plylang/dom/Html"
import { staticTextNode } from "@plylang/dom/Core/Element"
import {
  page,
  pageWith,
  pageWithPost,
  getEndpoint,
  postEndpoint,
  layout,
  onPost,
  withHead,
  guardRoutes,
  Respond,
  Render,
  renderPage,
} from "../dist/Route.js"
import { dispatch } from "../dist/Route/Dispatch.js"
import { Left, Right } from "@plylang/either"
import { requestOf } from "../dist/Http/Request.js"
import { wait } from "../foreign/Host/Node.js"
import { strMap } from "./helpers.mjs"
import { application, applicationWith, withMiddleware, withError, withEarlyHandlers } from "../dist/Route/App.js"
import { text, json, withCookie } from "../dist/Http/Response.js"
import { cookie } from "../dist/Http/Cookie.js"
import { pathOf, readJson } from "../dist/Http/Request.js"
import { etag, trailingSlash } from "../dist/Middleware.js"
import { okResult, errorResult, redirectResult } from "../dist/Route/LoadResult.js"
import { headTitle, emptyPatch } from "../dist/Html/Document.js"
import { fragment } from "../dist/Html/Fragment.js"
import { mapGet, line, wrapMain, withRunning, taskOf, taskChain } from "./helpers.mjs"

function quotedTag(body) {
  const sum = createHash("sha256").update(body).digest("base64url").slice(0, 11)
  return `"${sum}"`
}

describe("routing, pages, layouts, and parts", () => {
  it("handles pages, params, layouts, endpoints, JSON echo, Drawn outcomes, 405, and trailingSlash", async () => {
    const home = onPost(
      page("/", () => line("home")),
      () => taskOf(Respond(withCookie(text("set"), cookie("sid", "abc")))),
    )
    const post = page("/blog/:slug", (ctx) => line(mapGet(ctx.params, "slug")))
    const ping = getEndpoint("/api/ping", () => taskOf(text("pong")))
    const echo = postEndpoint("/api/echo", (ctx) =>
      taskChain(readJson(ctx.request), (either) =>
        taskOf(either.$$tag === "Right" ? json(either.value) : text(either.value)),
      ),
    )
    const draw = onPost(
      page("/draw", () => line("empty")),
      () => taskOf(renderPage(line("next"), emptyPatch())),
    )
    const awayPage = onPost(
      page("/away", () => line("secret")),
      () => taskOf(Render(redirectResult("/gone"))),
    )
    const refusePage = onPost(
      page("/refuse", () => line("secret")),
      () => taskOf(Render(errorResult(422, "nope"))),
    )
    const formPage = pageWithPost(
      "/form",
      () => taskOf(okResult("initial")),
      () => taskOf(Right(okResult("rerendered"))),
      (_ctx, msg) => line(msg),
      (_ctx, msg) => headTitle(msg),
    )

    const routes = layout(wrapMain)([
      home,
      post,
      draw,
      awayPage,
      refusePage,
      formPage,
      ping,
      echo,
    ])
    const app = withMiddleware(application(routes), [trailingSlash(false)])

    await withRunning(app, async (base) => {
      const pageRes = await fetch(`${base}/`)
      assert.equal(pageRes.status, 200)
      const html = await pageRes.text()
      assert.match(html, /kit-root/)
      assert.match(html, /<main><p>home<\/p><\/main>/)
      assert.doesNotMatch(html, /name="kit-live"/)

      const postRes = await fetch(`${base}/blog/hello`)
      assert.equal(postRes.status, 200)
      assert.match(await postRes.text(), /hello/)

      const slash = await fetch(`${base}/blog/hello/`, { redirect: "manual" })
      assert.equal(slash.status, 308)
      assert.equal(slash.headers.get("location"), "/blog/hello")

      const missed = await fetch(`${base}/missing`)
      assert.equal(missed.status, 404)
      const missedHtml = await missed.text()
      assert.match(missedHtml, /<main><p>404 no route<\/p><\/main>/)
      assert.match(missedHtml, /name="viewport"/)
      assert.match(missedHtml, /kit-root/)

      const denied = await fetch(`${base}/`, { method: "PUT" })
      assert.equal(denied.status, 405)
      assert.match(denied.headers.get("allow") ?? "", /GET/)

      const pong = await fetch(`${base}/api/ping`)
      assert.equal(pong.status, 200)
      assert.equal(await pong.text(), "pong")

      const sent = await fetch(`${base}/`, { method: "POST" })
      assert.equal(sent.status, 200)
      assert.match(sent.headers.get("set-cookie") ?? "", /sid=abc/)

      const echoed = await fetch(`${base}/api/echo`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify("ok"),
      })
      assert.equal(echoed.status, 200)
      assert.equal(await echoed.json(), "ok")

      const drawn = await fetch(`${base}/draw`, { method: "POST" })
      assert.equal(drawn.status, 200)
      const drawnHtml = await drawn.text()
      assert.match(drawnHtml, /kit-root/)
      assert.match(drawnHtml, /<main><p>next<\/p><\/main>/)
      assert.doesNotMatch(drawnHtml, /empty/)

      const sentAway = await fetch(`${base}/away`, { method: "POST", redirect: "manual" })
      assert.equal(sentAway.status, 303)
      assert.equal(sentAway.headers.get("location"), "/gone")
      assert.equal(await sentAway.text(), "")

      const refused = await fetch(`${base}/refuse`, { method: "POST" })
      assert.equal(refused.status, 422)
      const refusedHtml = await refused.text()
      assert.match(refusedHtml, /nope/)
      assert.match(refusedHtml, /kit-root/)
      assert.doesNotMatch(refusedHtml, /secret/)

      const pingHead = await fetch(`${base}/api/ping`, { method: "HEAD" })
      assert.equal(pingHead.status, 200)
      assert.equal(await pingHead.text(), "")

      const formGet = await fetch(`${base}/form`)
      assert.equal(formGet.status, 200)
      assert.match(await formGet.text(), /<title>initial<\/title>/)

      const formPost = await fetch(`${base}/form`, { method: "POST" })
      assert.equal(formPost.status, 200)
      const formPostHtml = await formPost.text()
      assert.match(formPostHtml, /<title>rerendered<\/title>/)
      assert.match(formPostHtml, /<main><p>rerendered<\/p><\/main>/)
    })
  })

  it("narrows Context state with guardRoutes and supports in-memory dispatch", async () => {
    const requireUser = (ctx) =>
      taskOf(ctx.state.$$tag === "Just" ? okResult(ctx.state.value) : redirectResult("/login"))
    const protectedRoutes = guardRoutes(requireUser, [
      page("/dashboard", (ctx) => line(`hello:${ctx.state}`)),
      getEndpoint("/api/me", (ctx) => taskOf(text(`user:${ctx.state}`))),
    ])
    const app = applicationWith(protectedRoutes, (req) => {
      const hdr = mapGet(req.headers, "x-user")
      return taskOf(hdr ? Just(hdr) : Nothing)
    })

    const anonPage = await wait(dispatch(app, requestOf("GET", "/dashboard", strMap(), "")))
    assert.equal(anonPage.status, 303)
    assert.equal(anonPage.body.location, "/login")

    const authedPage = await wait(
      dispatch(app, requestOf("GET", "/dashboard", strMap({ "x-user": "ada" }), "")),
    )
    assert.equal(authedPage.status, 200)
    assert.match(authedPage.body.text, /hello:ada/)

    const authedApi = await wait(
      dispatch(app, requestOf("GET", "/api/me", strMap({ "x-user": "ada" }), "")),
    )
    assert.equal(authedApi.status, 200)
    assert.equal(authedApi.body.text, "user:ada")
  })

  it("computes ETags, returns 304 for matching GET/HEAD, and appends Vary: cookie", async () => {
    const tagged = withMiddleware(
      application([
        onPost(
          page("/ping", () => line("hello")),
          () => taskOf(Respond(text("wrote"))),
        ),
      ]),
      [etag()],
    )

    await withRunning(tagged, async (base) => {
      const first = await fetch(`${base}/ping`)
      assert.equal(first.status, 200)
      const body = await first.text()
      const tag = quotedTag(body)
      assert.equal(first.headers.get("etag"), tag)
      assert.equal(first.headers.get("vary"), "kit-part")
      assert.equal(tag, quotedTag(body))
      assert.ok(body.includes("hello"))

      const again = await fetch(`${base}/ping`, { headers: { "if-none-match": tag } })
      assert.equal(again.status, 304)
      assert.equal(await again.text(), "")
      assert.equal(again.headers.get("etag"), tag)

      const cooked = await fetch(`${base}/ping`, { headers: { cookie: "a=b" } })
      assert.equal(cooked.status, 200)
      assert.equal(cooked.headers.get("etag"), tag)
      assert.equal(cooked.headers.get("vary"), "kit-part, cookie")

      const head = await fetch(`${base}/ping`, { method: "HEAD" })
      assert.equal(head.status, 200)
      const emptyTag = quotedTag("")
      assert.equal(head.headers.get("etag"), emptyTag)
      assert.equal(await head.text(), "")

      const headAgain = await fetch(`${base}/ping`, {
        method: "HEAD",
        headers: { "if-none-match": emptyTag },
      })
      assert.equal(headAgain.status, 304)
      assert.equal(await headAgain.text(), "")

      const posted = await fetch(`${base}/ping`, { method: "POST" })
      assert.equal(posted.status, 200)
      assert.equal(await posted.text(), "wrote")
      assert.equal(posted.headers.get("etag"), null)

      const missed = await fetch(`${base}/missing`)
      assert.equal(missed.status, 404)
      assert.equal(missed.headers.get("etag"), null)
    })
  })

  it("short-circuits withEarlyHandlers before applicationWith state runs", async () => {
    let stateReads = 0
    const early = withEarlyHandlers(
      applicationWith([page("/", () => line("home"))], () => {
        stateReads += 1
        return taskOf(undefined)
      }),
      [(request) => taskOf(pathOf(request) === "/early" ? Just(text("early")) : Nothing)],
    )

    await withRunning(early, async (base) => {
      const skipped = await fetch(`${base}/early`)
      assert.equal(skipped.status, 200)
      assert.equal(await skipped.text(), "early")
      assert.equal(stateReads, 0)

      const home = await fetch(`${base}/`)
      assert.equal(home.status, 200)
      assert.match(await home.text(), /home/)
      assert.equal(stateReads, 1)
    })
  })

  it("renders custom App.error pages via withError", async () => {
    const customErrApp = withError(
      application([page("/", () => line("ok"))]),
      (_ctx, code, msg) => line(`err:${code}:${msg}`),
    )

    await withRunning(customErrApp, async (base) => {
      const res = await fetch(`${base}/nope`)
      assert.equal(res.status, 404)
      assert.match(await res.text(), /<p>err:404:no route<\/p>/)
    })
  })

  it("applies withHead on pageWith routes", async () => {
    const headed = withHead(
      pageWith(
        "/headed",
        () => taskOf(okResult({ body: "Headed body" })),
        (_ctx, data) => line(data.body),
      ),
      () => headTitle("Headed Title"),
    )

    await withRunning(application([headed]), async (base) => {
      const res = await fetch(`${base}/headed`)
      assert.equal(res.status, 200)
      const html = await res.text()
      assert.match(html, /<title>Headed Title<\/title>/)
      assert.match(html, /<p>Headed body<\/p>/)
    })
  })

  it("serves kit-part partial swaps and sets Vary: kit-part", async () => {
    const textStr = { textNode: staticTextNode }
    const regionApp = application([page("/", () => fragment(textNode(textStr, p(), "one"), "note"))])

    await withRunning(regionApp, async (base) => {
      const whole = await fetch(`${base}/`)
      const wholeText = await whole.text()
      assert.match(wholeText, /<!doctype html>/)
      assert.match(wholeText, /<p data-kit-part="note">one<\/p>/)
      assert.match(whole.headers.get("vary") || "", /kit-part/)

      const piece = await fetch(`${base}/`, { headers: { "kit-part": "note" } })
      assert.equal(piece.status, 200)
      assert.equal(await piece.text(), `<p data-kit-part="note">one</p>`)
      assert.match(piece.headers.get("vary") || "", /kit-part/)

      const missing = await fetch(`${base}/`, { headers: { "kit-part": "other" } })
      assert.match(await missing.text(), /<!doctype html>/)

      const wild = await fetch(`${base}/`, { headers: { "kit-part": "no pe" } })
      assert.match(await wild.text(), /<!doctype html>/)
    })
  })
})
