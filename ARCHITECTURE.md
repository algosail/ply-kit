# @plylang/kit Architecture

`@plylang/kit` follows a strict boundary between **Ply application logic** (`src/`) and **minimal host FFI primitives** (`foreign/`): foreign JS only exposes platform APIs that Ply cannot express natively (`node:http`, `node:fs`, `node:crypto`, Cloudflare Workers / Durable Objects, browser DOM/History/WebSocket/Fetch). All routing, parsing, validation, cookie signing, CSRF verification, CSP formatting, navigation state, and HTML/document assembly are written in Ply.

## Directory Layout

```text
ply-kit/
├── src/
│   ├── Kit.ply               # Public umbrella re-exports
│   ├── Http/                 # HTTP protocol & primitives
│   │   ├── Request.ply       # Request record, URL path/query/form/cookie parsing
│   │   ├── Response.ply      # Response (TextResponse, Binary, Redirect, ErrorResponse, StreamResponse) & WireResponse
│   │   ├── Context.ply       # Context s + param/query/header/cookie/body accessors
│   │   ├── Cookie.ply        # Cookie builder, SameSite ADT, HMAC-SHA-256 signing
│   │   ├── Json.ply          # Json interop & field helpers
│   │   └── Crypto.ply        # Thin node:crypto primitives
│   ├── Route.ply             # Route s, PageView, LayoutView, page/pageWith/pageFull, layout/layoutWith
│   ├── Route/                # Routing, flows & dispatch
│   │   ├── Pattern.ply       # Route pattern parsing, matching, specificity sorting
│   │   ├── LoadResult.ply    # LoadResult a (LoadOk | LoadRedirect | LoadError)
│   │   ├── Flow.ply          # Monadic Task (LoadResult a) & Task (Either ActionResult a) pipelines
│   │   ├── Table.ply         # Sorted route lookup (RouteMatch s)
│   │   ├── App.ply           # App s + application / applicationWith / with* builders
│   │   └── Dispatch.ply      # Request dispatch: earlyHandlers -> state -> route -> middleware -> layouts -> page
│   ├── Middleware.ply        # Middleware s (before/after/around/shortCircuit/whenContext/forRoute/cors/trailingSlash/etag)
│   ├── Middleware/
│   │   ├── Csrf.ply          # CSRF middleware & csrfField
│   │   └── Csp.ply           # CSP builder (defaultCsp, setDirective, allowDirective, allowScript, allowStyle, reportOnly)
│   ├── Html/                 # HTML documents, CSS rendering, partial swaps, islands
│   │   ├── Document.ply      # Head, HeadPatch, mergePatch, metaTag/stylesheet, renderDocument
│   │   ├── Render.ply        # DOM walk -> HTML + @plylang/css links/tags + import map
│   │   ├── Fragment.ply      # Partial HTML fragments (data-kit-part / data-kit-into / kit-part)
│   │   └── Island.ply        # Island boundary marker (data-island / data-props)
│   ├── Client/               # Browser runtime
│   │   ├── Fetch.ply         # Cancellable fetchText/fetchJson, lazy taskToStream, watchSse/watchWebSocket
│   │   ├── Navigate.ply      # Browser navigation, partial swap, history/scroll, /live reconnect
│   │   └── Hydrate.ply       # Browser entry script starting Navigate + hydrating islands
│   ├── Live.ply              # /live WebSocket route, broadcast, invalidateFragment
│   ├── Live/
│   │   ├── Event.ply         # Live/SSE LiveEvent type + liveUrl
│   │   ├── Channel.ply       # Live broadcast broker bridge (Node process / Worker KitLive)
│   │   ├── Broker.ply        # In-memory SSE listener registry
│   │   └── Sse.ply           # SSE channels (sseChannel, withHeartbeat, withReplay, sseRoute)
│   ├── Static/               # Static assets, prerendering & feeds
│   │   ├── Files.ply         # Binary-safe static asset serving with ETag & Cache-Control
│   │   ├── Manifest.ply      # Static page prerendering (prerender, withPrerendered, StaticManifest)
│   │   ├── Store.ply         # kit-data.json disk persistence (Node build-time)
│   │   ├── Pages.ply         # Static HTML file export (savePages)
│   │   └── Feed.ply          # robots.txt, sitemap.xml, and RSS 2.0 feeds
│   └── Host/                 # Platform adapters
│       ├── Node.ply          # Node.js HTTP + WebSocket + SSE server (listen, listenAt)
│       └── Worker.ply        # Cloudflare Worker fetch adapter (worker)
├── foreign/                  # Minimal JS FFI mirroring src/ (Http, Route, Html, Client, Live, Static, Host)
├── bin/                      # CLI (kit.js) and build pipeline (ClientBuild, IslandPlugin, Prepare, Client)
└── test/                     # Modular node:test suites
```

## Request Lifecycle

1. **`earlyHandlers` (`Array EarlyHandler`)**: runs on the raw `Request` before `state` (used for static files via `Static/Files.serveStatic` and prerendered HTML cache via `Static/Manifest.withPrerendered`).
2. **`state` (`Request -- Task s`)**: computes typed per-request state `s` (e.g. `Maybe User` from a signed session cookie).
3. **Route lookup (`Route/Table.lookupRoute`)**: matches the path against specificity-sorted routes (`Static` before `Param` before `Rest`) and populates `Context.params` and `Context.routeId`.
4. **Middleware stack (`App.middleware : Array (Middleware s)`)**: wraps the inner handler outermost-first (`trailingSlash`, `csrfMiddleware`, `csp`, `etag`, custom auth middleware). On both Node (`Host/Node`) and Cloudflare Workers (`Host/Worker`), `/live` WebSocket upgrades pass through the full `App` pipeline before switching protocols.
5. **Dispatch (`Route/Dispatch.ply`)**:
   - **Pages**: run outer-to-inner `Layout` handlers (`LoadResult LayoutView`), then `PageRoute.render` (`LoadResult PageView`), short-circuiting on `LoadRedirect` or `LoadError` (rendered via `App.error`).
   - **Method actions (`onPost`, `onMethod`, endpoints)**: return `ActionResult` (`Respond Response` or `Render (LoadResult PageView)`).
   - **Partial swaps**: when header `kit-part: <name>` is present and the rendered tree contains `data-kit-part="<name>"`, only that fragment (plus its worn CSS) is returned, with `Vary: kit-part`.
   - **Live opt-in**: `<meta name="kit-live" content="1">` is emitted only when the application mounts `Live.liveRoute` (`"/live"`).

## Browser Runtime & Bundling

- Every HTML document loads one module script: `/_kit/pkg/kit/dist/Client/Hydrate.js`.
- `Client/Hydrate.ply` starts `Client/Navigate.startNavigation`, starts `startLiveSync` only if `<meta name="kit-live">` is present, and dynamically imports + hydrates each `[data-island]` element by calling `loaded[fn](...args)`.
- `kit build` and `kit dev` instrument exported functions under `dist/Island/` on the server bundle (`bin/IslandPlugin.js`) so `props [ myIsland ] island` discovers the module URL, export name, and arguments automatically during SSR without path strings or magic export names. Client bundles remain completely clean and uninstrumented.
