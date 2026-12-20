import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { perform } from "@plylang/effect"
import {
  page,
  pageWith,
  pageFull,
  layout,
  staticRoute,
  paths,
  withHead,
} from "../dist/Route.js"
import { application, withEarlyHandlers } from "../dist/Route/App.js"
import {
  serveStatic,
  withStaticPrefix,
  withCacheControl,
  staticDir,
  withFileFilter,
  immutableCache,
} from "../dist/Static/Files.js"
import {
  feedItem,
  feedItemSummary,
  feed,
  feedOf,
  sitemap,
  robots,
  robotsWith,
} from "../dist/Static/Feed.js"
import { okResult, errorResult } from "../dist/Route/LoadResult.js"
import { prerender, withPrerendered, prerenderManifestFile } from "../dist/Static/Manifest.js"
import { savePrerenderMap, loadPrerenderMap } from "../dist/Static/Store.js"
import { savePages } from "../dist/Static/Pages.js"
import { headTitle } from "../dist/Html/Document.js"
import { wait } from "../foreign/Host/Node.js"
import { strMap, mapGet, line, wrapMain, withRunning, withTempDir, taskOf } from "./helpers.mjs"

describe("static prebuild, assets, and feeds", () => {
  it("prepares static routes, persists records, and serves prebuilt pages without re-running loaders", async () => {
    let reads = 0
    const titleOf = (_ctx, data) => line(data.title)
    const plain = staticRoute(
      pageWith(
        "/plain",
        () => {
          reads += 1
          return taskOf(okResult({ title: "Plain" }))
        },
        titleOf,
      ),
    )
    const notes = paths(
      staticRoute(
        pageWith(
          "/notes/:slug",
          (ctx) => {
            reads += 1
            if (mapGet(ctx.params, "slug") === "gone") return taskOf(errorResult(404, "gone"))
            return taskOf(okResult({ title: "Hello" }))
          },
          titleOf,
        ),
      ),
      () => taskOf([strMap({ slug: "hello" }), strMap({ slug: "gone" })]),
    )
    const skipped = staticRoute(
      pageWith(
        "/skip/:id",
        () => {
          reads += 1
          return taskOf(okResult({ title: "Skip" }))
        },
        titleOf,
      ),
    )

    const built = application([plain, notes, skipped])
    const ready = await wait(prerender(built))
    assert.deepEqual([...ready.routes].sort(), ["/notes/:slug", "/plain"])
    assert.match(mapGet(ready.pages, "/plain"), /<p>Plain<\/p>/)
    assert.match(mapGet(ready.pages, "/notes/hello"), /<p>Hello<\/p>/)
    assert.equal(mapGet(ready.pages, "/notes/gone"), undefined)
    assert.deepEqual(ready.skipped, ["/notes/gone"])
    assert.equal(reads, 3)

    await withTempDir("kit-data-", async (dir) => {
      perform(savePrerenderMap(dir, ready))
      const written = JSON.parse(readFileSync(join(dir, prerenderManifestFile()), "utf8"))
      assert.match(written["/plain"], /<p>Plain<\/p>/)
      assert.match(written["/notes/hello"], /<p>Hello<\/p>/)
      assert.equal(written["/notes/gone"], undefined)

      const opened = perform(loadPrerenderMap(dir))
      const again = withPrerendered(built, opened)
      reads = 0

      await withRunning(again, async (dataBase) => {
        const plainRes = await fetch(`${dataBase}/plain`)
        assert.equal(plainRes.status, 200)
        assert.match(await plainRes.text(), /Plain/)

        const helloRes = await fetch(`${dataBase}/notes/hello`)
        assert.equal(helloRes.status, 200)
        assert.match(await helloRes.text(), /Hello/)
        assert.equal(reads, 0)

        const goneRes = await fetch(`${dataBase}/notes/gone`)
        assert.equal(goneRes.status, 404)
        assert.match(await goneRes.text(), /gone/)
        assert.equal(reads, 1)

        const otherRes = await fetch(`${dataBase}/notes/other`)
        assert.equal(otherRes.status, 200)
        assert.match(await otherRes.text(), /Hello/)
        assert.equal(reads, 2)
      })
    })
  })

  it("saves static HTML pages with savePages including withHead on pageWith", async () => {
    const htmlHome = withHead(staticRoute(page("/", () => line("Shelf"))), () => headTitle("Shelf"))
    const htmlNotes = paths(
      staticRoute(
        pageFull(
          "/notes/:slug",
          (ctx) => {
            if (mapGet(ctx.params, "slug") === "gone") return taskOf(errorResult(404, "gone"))
            return taskOf(okResult({ title: "Hello" }))
          },
          (_ctx, data) => line(data.title),
          (_ctx, data) => headTitle(data.title),
        ),
      ),
      () => taskOf([strMap({ slug: "hello" }), strMap({ slug: "gone" })]),
    )
    const htmlHeaded = withHead(
      staticRoute(
        pageWith(
          "/headed",
          () => taskOf(okResult({ body: "Headed body" })),
          (_ctx, data) => line(data.body),
        ),
      ),
      () => headTitle("Headed Title"),
    )
    const htmlLive = page("/live", () => line("live"))
    const htmlApp = application(layout(wrapMain)([htmlHome, htmlNotes, htmlHeaded, htmlLive]))

    await withTempDir("kit-pages-", async (pagesDir) => {
      await wait(savePages(htmlApp, pagesDir))
      const homeFile = readFileSync(join(pagesDir, "index.html"), "utf8")
      const helloFile = readFileSync(join(pagesDir, "notes/hello/index.html"), "utf8")
      const headedFile = readFileSync(join(pagesDir, "headed/index.html"), "utf8")
      assert.match(homeFile, /<title>Shelf<\/title>/)
      assert.match(helloFile, /<title>Hello<\/title>/)
      assert.match(headedFile, /<title>Headed Title<\/title>/)
      assert.match(headedFile, /<p>Headed body<\/p>/)
      assert.match(homeFile, /kit-root/)
      assert.equal(
        homeFile.includes('<script type="module" src="/_kit/pkg/kit/dist/Client/Hydrate.js"></script>'),
        true,
      )
      assert.equal(existsSync(join(pagesDir, "notes/gone/index.html")), false)
      assert.equal(existsSync(join(pagesDir, "live/index.html")), false)

      await withRunning(htmlApp, async (base) => {
        assert.equal(await (await fetch(`${base}/`)).text(), homeFile)
        assert.equal(await (await fetch(`${base}/notes/hello`)).text(), helloFile)

        const headedRes = await fetch(`${base}/headed`)
        assert.equal(headedRes.status, 200)
        const headedHtml = await headedRes.text()
        assert.match(headedHtml, /<title>Headed Title<\/title>/)
        assert.match(headedHtml, /<p>Headed body<\/p>/)

        const goneRes = await fetch(`${base}/notes/gone`)
        assert.equal(goneRes.status, 404)
        assert.match(await goneRes.text(), /gone/)

        const liveRes = await fetch(`${base}/live`)
        assert.equal(liveRes.status, 200)
        assert.match(await liveRes.text(), /live/)
      })
    })
  })

  it("serves static assets with fileDir, fileBase, fileCache, fileServes, binary PNG integrity, ETag 304, and traversal protection", async () => {
    await withTempDir("kit-static-", async (dir) => {
      const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0x00, 0xfe])
      writeFileSync(join(dir, "shelf.txt"), "The shelf file.")
      writeFileSync(join(dir, "note.md"), "A note.")
      writeFileSync(join(dir, "hidden.txt"), "secret")
      writeFileSync(join(dir, "pixel.png"), pngBytes)
      const info = statSync(join(dir, "shelf.txt"))
      const weak = `W/"${info.size.toString(16)}-${info.mtime.getTime().toString(16)}"`

      const files = withFileFilter(
        withCacheControl(staticDir(dir), (name) => (name === "shelf.txt" ? immutableCache(name) : "no-cache")),
        (name) => name !== "hidden.txt",
      )
      const filed = withEarlyHandlers(application([page("/", () => line("home"))]), [serveStatic(files)])

      await withRunning(filed, async (base) => {
        const file = await fetch(`${base}/static/shelf.txt`)
        assert.equal(file.status, 200)
        assert.equal(await file.text(), "The shelf file.")
        assert.equal(file.headers.get("content-type"), "text/plain; charset=utf-8")
        assert.equal(file.headers.get("cache-control"), "public, max-age=31536000, immutable")
        assert.equal(file.headers.get("etag"), weak)

        const cached = await fetch(`${base}/static/shelf.txt`, { headers: { "if-none-match": weak } })
        assert.equal(cached.status, 304)
        assert.equal(await cached.text(), "")
        assert.equal(cached.headers.get("etag"), weak)
        assert.equal(cached.headers.get("cache-control"), "public, max-age=31536000, immutable")

        const png = await fetch(`${base}/static/pixel.png`)
        assert.equal(png.status, 200)
        assert.equal(png.headers.get("content-type"), "image/png")
        const gotBytes = Buffer.from(await png.arrayBuffer())
        assert.deepEqual(gotBytes, pngBytes)

        const note = await fetch(`${base}/static/note.md`)
        assert.equal(note.status, 200)
        assert.equal(note.headers.get("cache-control"), "no-cache")
        assert.equal(await note.text(), "A note.")

        const missing = await fetch(`${base}/static/missing`)
        assert.equal(missing.status, 404)
        assert.match(await missing.text(), /missing/)

        const hidden = await fetch(`${base}/static/hidden.txt`)
        assert.equal(hidden.status, 404)
        const hiddenBody = await hidden.text()
        assert.equal(hiddenBody.includes("secret"), false)

        const climbed = await fetch(`${base}/static/%2e%2e/shelf.txt`)
        assert.equal(climbed.status, 404)
        assert.equal((await climbed.text()).includes("The shelf file."), false)

        const headFile = await fetch(`${base}/static/shelf.txt`, { method: "HEAD" })
        assert.equal(headFile.status, 200)
        assert.equal(await headFile.text(), "")

        const postFile = await fetch(`${base}/static/shelf.txt`, { method: "POST" })
        assert.equal(postFile.status, 405)
        assert.equal(postFile.headers.get("allow"), "GET, HEAD")

        const home = await fetch(`${base}/`)
        assert.equal(home.status, 200)
        assert.match(await home.text(), /home/)

        const outside = await fetch(`${base}/outside`)
        assert.equal(outside.status, 404)
        assert.match(await outside.text(), /no route/)
      })

      const customBaseApp = withEarlyHandlers(application([page("/", () => line("home"))]), [
        serveStatic(withStaticPrefix(staticDir(dir), "/assets")),
      ])
      await withRunning(customBaseApp, async (base) => {
        const res = await fetch(`${base}/assets/shelf.txt`)
        assert.equal(res.status, 200)
        assert.equal(await res.text(), "The shelf file.")
      })
    })
  })

  it("serves RSS feed with Context, sitemap XML, robotsWith, and default robots.txt", async () => {
    let feedSawPath = ""
    const rss = application([
      feed(feedOf("http://127.0.0.1", "Shelf"), (ctx) => {
        feedSawPath = ctx.path
        return taskOf([feedItemSummary(feedItem("A & B", "/notes/hello"), "The first page.")])
      }),
      sitemap("http://127.0.0.1", ["/", "/notes/hello"]),
      robotsWith("http://127.0.0.1"),
    ])

    await withRunning(rss, async (base) => {
      const res = await fetch(`${base}/feed.xml`)
      assert.equal(res.status, 200)
      assert.equal(feedSawPath, "/feed.xml")
      assert.equal(res.headers.get("content-type"), "application/rss+xml; charset=utf-8")
      const xml = await res.text()
      assert.match(xml, /<rss version="2.0"/)
      assert.match(xml, /<title>A &amp; B<\/title>/)
      assert.match(xml, /<link>http:\/\/127\.0\.0\.1\/notes\/hello<\/link>/)
      assert.match(xml, /<guid isPermaLink="false">http:\/\/127\.0\.0\.1\/notes\/hello<\/guid>/)
      assert.match(xml, /<description>The first page\.<\/description>/)

      const mapRes = await fetch(`${base}/sitemap.xml`)
      assert.equal(mapRes.status, 200)
      assert.equal(mapRes.headers.get("content-type"), "application/xml; charset=utf-8")
      const mapXml = await mapRes.text()
      assert.match(mapXml, /<loc>http:\/\/127\.0\.0\.1\/notes\/hello<\/loc>/)

      const robRes = await fetch(`${base}/robots.txt`)
      assert.equal(robRes.status, 200)
      assert.match(await robRes.text(), /Sitemap: http:\/\/127\.0\.0\.1\/sitemap\.xml/)
    })

    await withRunning(application([robots()]), async (base) => {
      const robRes = await fetch(`${base}/robots.txt`)
      assert.equal(robRes.status, 200)
      assert.equal(await robRes.text(), "User-agent: *\nAllow: /\n")
    })
  })
})
