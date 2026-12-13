# @plylang/kit

Full-stack web framework for [Ply](https://github.com/plylang/plylang): typed SSR pages, layouts, monadic request flows, middleware, partial HTML updates, islands, SSE/WebSocket live updates, and static prerendering — running on both **Node.js** and **Cloudflare Workers**.

## Core Concepts

- **Typed `App s` / `Context s` / `Route s`**: per-request state `s` (e.g. `Unit` or `Maybe User`) flows through middleware (`Middleware s`), loaders, views, heads, and error pages without untyped `Json` glue.
- **Typed pages & layouts**: `page`, `pageWith`, `pageFull`, `layout`, `layoutWith` pass loaded domain values directly to `@plylang/dom` views (`Html Unit`) and document `<head>` patches (`HeadPatch`).
- **Monadic request pipelines (`Route/Flow`)**: `loadOk`, `orHttpError`, `orNotFound`, `thenLoad`, `mapLoad`, `withLoaded`, and action pipelines `actOk`, `actRedirect`, `actError`, `thenAct`, `withAct`, `finishAct` eliminate repetitive `Either`/`LoadResult` branching.
- **Islands (`Html/Island` + `Client/Hydrate`)**: modules under `src/Island/` export `view` and are hydrated selectively in the browser; `Client/Navigate` handles client-side navigation, partial fragment swaps (`data-kit-part` / `data-kit-into`), and optional `/live` WebSocket refresh.
- **Scoped CSS (`@plylang/css`)**: `kit build` extracts per-chunk `.css` files and links only the stylesheets used by each rendered page.

## Quick Example

### A typed page with `Flow`

```ply
( helloRoute ) @

"@plylang/kit/Http/Context" ( Context, paramOr ) ~
"@plylang/kit/Route" ( Route, pageFull ) ~
"@plylang/kit/Route/LoadResult" ( LoadResult ) ~
"@plylang/kit/Route/Flow" ( loadOk ) ~
"@plylang/kit/Html/Document" ( HeadPatch, headTitle ) ~
"@plylang/dom" ( Html ) ~
"@plylang/dom/Html" ( h1, text ) ~

.loadName ( ( Context Unit ) -- ( Task ( LoadResult Str ) ) ) [
  "name" "world" paramOr loadOk
] ::

.helloView ( ( Context Unit ) Str -- ( Html Unit ) ) [
  nip h1 swap text
] ::

.helloHead ( ( Context Unit ) Str -- HeadPatch ) [
  nip headTitle
] ::

.helloRoute ( -- ( Route Unit ) ) [
  "/hello/:name" [ loadName ] [ helloView ] [ helloHead ] pageFull
] ::
```

### An application with typed state

```ply
( pressApp ) @

"@plylang/kit/Route/App" ( App, applicationWith, withMiddleware, withError, withAppHead ) ~
"@plylang/kit/Middleware" ( trailingSlash, etag ) ~
"@plylang/kit/Middleware/Csrf" ( csrfMiddleware ) ~
"@plylang/kit/Middleware/Csp" ( defaultCsp, allowStyle, csp ) ~

.pressApp ( -- ( App Session ) ) [
  routes [ sessionState ] applicationWith
  < false trailingSlash
    csrfMiddleware
    defaultCsp "'self' 'unsafe-inline'" allowStyle csp
    etag > withMiddleware
  [ errorView ] withError
  [ appHead ] withAppHead
] ::
```

### An island (`src/Island/Counter.ply`)

```ply
( view ) @

"@plylang/dom" ( Component, component ) ~
"@plylang/kit/Html/Island" ( island ) ~

.view ( Num -- ( Component Unit ) ) [
  dup [ counterView ] component
  "Island/Counter" island
] ::
```

## CLI

```sh
kit build [--app Module] [--assets dir]
kit dev   [--app Module] [--assets dir]
```

- `kit build`: runs `plylang build`, bundles islands and `Client/Hydrate.js` with esbuild into `dist/assets/_kit/`, extracts CSS chunks, bundles `worker.js` into `dist/server.js`, and copies `static/`.
- `kit dev`: runs `plylang build --watch` alongside `wrangler dev` with an inline dev import map and live `<style>` tags.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the internal module structure and runtime flow.
