# @plylang/kit

Full-stack web framework for Ply: typed routes, pages, layouts, middleware, and live channels.
Runtime-agnostic core barrel. Import platform adapters from their subpaths:
  @plylang/kit/Host/Node, @plylang/kit/Host/Worker, @plylang/kit/Client/Fetch,
  @plylang/kit/Static/Files, @plylang/kit/Static/Pages, @plylang/kit/Static/Store.

- [Live](#plylangkitlive)
- [Middleware](#plylangkitmiddleware)
- [Route](#plylangkitroute)
- [Auth/Password](#plylangkitauthpassword)
- [Client/Fetch](#plylangkitclientfetch)
- [Host/Node](#plylangkithostnode)
- [Host/Worker](#plylangkithostworker)
- [Html/Document](#plylangkithtmldocument)
- [Html/Fragment](#plylangkithtmlfragment)
- [Html/Island](#plylangkithtmlisland)
- [Html/Style](#plylangkithtmlstyle)
- [Http/Context](#plylangkithttpcontext)
- [Http/Cookie](#plylangkithttpcookie)
- [Http/Form](#plylangkithttpform)
- [Http/Json](#plylangkithttpjson)
- [Http/Request](#plylangkithttprequest)
- [Http/Response](#plylangkithttpresponse)
- [Live/Sse](#plylangkitlivesse)
- [Middleware/Csp](#plylangkitmiddlewarecsp)
- [Middleware/Csrf](#plylangkitmiddlewarecsrf)
- [Route/App](#plylangkitrouteapp)
- [Route/Flow](#plylangkitrouteflow)
- [Route/LoadResult](#plylangkitrouteloadresult)
- [Route/Pattern](#plylangkitroutepattern)
- [Static/Feed](#plylangkitstaticfeed)
- [Static/Files](#plylangkitstaticfiles)
- [Static/Manifest](#plylangkitstaticmanifest)
- [Static/Pages](#plylangkitstaticpages)
- [Static/Store](#plylangkitstaticstore)

### Re-exports

- [Http/Json](#plylangkithttpjson): `Json`, `jsonFromStr`, `strFromJson`, `emptyJson`, `strJson`, `numJson`, `boolJson`, `nullJson`, `arrayJson`, `arrayOfJson`, `entriesOfJson`, `atJson`, `strOfJson`, `numOfJson`, `boolOfJson`, `isNullJson`, `insertJson`, `putStr`, `putNum`, `putBool`, `strAt`, `maybeStrAt`, `numAt`, `boolAt`, `boolNumAt`
- [Http/Cookie](#plylangkithttpcookie): `SameSite`, `SameSiteLax`, `SameSiteStrict`, `SameSiteNone`, `Cookie`, `cookie`, `withMaxAge`, `withCookiePath`, `allowJsCookie`, `allowHttpCookie`, `withSameSite`, `expireCookie`, `clearCookie`, `isHttps`, `serializeCookie`, `signValue`, `verifyValue`, `signedCookie`, `verifySignedCookie`, `issueSignedCookie`, `readSignedCookie`
- [Http/Response](#plylangkithttpresponse): `Bytes`, `Response`, `body`, `bodyBytes`, `json`, `text`, `html`, `noContent`, `redirect`, `redirectTo`, `errorResponse`, `withStatus`, `withHeader`, `withCookie`, `vary`, `statusOf`, `responseHeader`, `bodyOf`
- [Http/Request](#plylangkithttprequest): `Request`, `Bindings`, `bindingStr`, `hasBinding`, `methodOf`, `urlOf`, `pathOf`, `queryOf`, `requestHeaders`, `requestHeader`, `requestCookies`, `clientOf`, `bindingsOf`, `readText`, `readJson`, `readForm`
- [Http/Form](#plylangkithttpform): `FormMap`, `firstField`, `trimmedField`, `hasField`, `queryField`, `paramAt`
- [Http/Context](#plylangkithttpcontext): `Context`, `contextOf`, `param`, `paramOr`, `queryParam`, `queryOr`, `reqHeader`, `reqCookie`, `readBodyForm`, `readBodyJson`, `readBodyText`
- [Auth/Password](#plylangkitauthpassword): `PasswordHash`, `dummyHash`, `hashPassword`, `verifyPassword`
- [Route/Pattern](#plylangkitroutepattern): `href`, `safeLocalPath`, `encodeUri`
- [Route/LoadResult](#plylangkitrouteloadresult): `LoadResult`, `LoadOk`, `LoadRedirect`, `LoadError`, `okResult`, `statusResult`, `redirectResult`, `redirectStatusResult`, `errorResult`
- [Route/Flow](#plylangkitrouteflow): `loadOk`, `loadRedirect`, `loadError`, `loadServerError`, `loadNotFound`, `loadForbidden`, `orHttpError`, `orServerError`, `orNotFound`, `orFound`, `requireFound`, `thenLoad`, `mapLoad`, `withLoaded`, `withLoadEither`, `withLoad`, `actOk`, `actReturn`, `actRedirect`, `actError`, `actServerError`, `actNotFound`, `actForbidden`, `actOrError`, `actOrServerError`, `actOrNotFound`, `actOrFound`, `actRequireFound`, `thenAct`, `mapAct`, `withAct`, `withActEither`, `withActOk`, `finishAct`
- [Route](#plylangkitroute): `Route`, `Layout`, `PageView`, `LayoutView`, `ActionResult`, `Respond`, `Render`, `renderView`, `renderPage`, `renderResult`, `methodHandler`, `page`, `pageWith`, `pageFull`, `endpoint`, `onMethod`, `onGet`, `onPost`, `onPut`, `onPatch`, `onDelete`, `withHead`, `layout`, `layoutWith`, `staticRoute`, `paths`
- [Route/App](#plylangkitrouteapp): `App`, `EarlyHandler`, `application`, `applicationWith`, `withMiddleware`, `withError`, `withAppHead`, `withEarlyHandlers`
- [Middleware](#plylangkitmiddleware): `Middleware`, `before`, `after`, `around`, `shortCircuit`, `whenContext`, `forRoute`, `composeMiddleware`, `cors`, `trailingSlash`, `etag`
- [Middleware/Csp](#plylangkitmiddlewarecsp): `CspPolicy`, `defaultCsp`, `setDirective`, `allowDirective`, `allowScript`, `allowStyle`, `reportOnly`, `csp`
- [Middleware/Csrf](#plylangkitmiddlewarecsrf): `CsrfConfig`, `defaultCsrf`, `withTrustedOrigin`, `skipOriginCheck`, `allowInsecureCookie`, `csrfMiddleware`, `csrfWith`, `csrfToken`, `csrfField`
- [Html/Document](#plylangkithtmldocument): `escapeText`, `renderDocument`, `Head`, `HeadPatch`, `FieldUpdate`, `Keep`, `Replace`, `defaultHead`, `applyHeadPatch`, `emptyPatch`, `mergePatch`, `noHead`, `headTitle`, `headWith`, `clearHeadTitle`, `headMetas`, `headLinks`, `htmlLang`, `htmlDir`, `metaTag`, `metaProp`, `linkTag`, `stylesheet`, `RenderedHtml`, `renderHtml`, `rawHtml`
- [Html/Style](#plylangkithtmlstyle): `classed`, `classes`, `bindCssClass`
- [Html/Island](#plylangkithtmlisland): `island`
- [Html/Fragment](#plylangkithtmlfragment): `fragment`, `swapTarget`, `appendTo`, `prependTo`
- [Live](#plylangkitlive): `LiveEvent`, `liveEvent`, `withEventType`, `withEventId`, `withRetry`, `liveRoute`, `broadcast`, `invalidateFragment`
- [Live/Sse](#plylangkitlivesse): `SseChannel`, `sseChannel`, `withHeartbeat`, `withReplay`, `sseRoute`, `publishSse`, `sendInvalidate`
- [Static/Manifest](#plylangkitstaticmanifest): `StaticManifest`, `emptyManifest`, `withAssetPrefix`, `withPrerenderedPages`, `PrerenderResult`, `prerender`, `withPrerendered`
- [Static/Feed](#plylangkitstaticfeed): `robotsTxt`, `robotsSitemap`, `sitemapXml`, `robots`, `robotsWith`, `sitemap`, `FeedItem`, `feedItem`, `feedItemId`, `feedItemPublished`, `feedItemSummary`, `feedItemAuthor`, `Feed`, `feedOf`, `feedDescription`, `feedLanguage`, `feedAt`, `feedXml`, `feedResponse`, `feed`

---

## @plylang/kit/Live

The /live WebSocket channel. An event is JSON; data is required and event, id, and retry are optional.
When retry is absent the client waits one second. The host writes the event; the response body does not.

### Types

#### `.LiveEvent ( LiveEvent .data Str .event ( Maybe Str ) .id ( Maybe Str ) .retry ( Maybe Num ) ) ;`

A live event payload with required data and optional event type, id, and reconnect retry delay (ms).

### Words

#### `.liveRoute ( -- ( Route s ) ) ::`

GET /live. Without Upgrade: websocket the status is 426.

#### `.broadcast ( ( Context s ) LiveEvent -- ( Effect Unit ) ) ::`

Broadcasts an event on this request's live broker (process-wide on Node, KitLive on Workers).
With no open socket the event is dropped.

#### `.invalidateFragment ( ( Context s ) Str -- ( Effect Unit ) ) ::`

Broadcasts a kit-part invalidation event naming the fragment to refresh.

#### `.liveEvent ( Str -- LiveEvent ) ::`

Creates a LiveEvent carrying the given data payload with no event type, id, or retry.

#### `.withEventType ( LiveEvent Str -- LiveEvent ) ::`

Sets the event type name on a LiveEvent.

#### `.withEventId ( LiveEvent Str -- LiveEvent ) ::`

Sets the event identifier on a LiveEvent.

#### `.withRetry ( LiveEvent Num -- LiveEvent ) ::`

Sets the client reconnect retry interval (in milliseconds) on a LiveEvent.

#### `.eventToJson ( LiveEvent -- Str ) ::`

The JSON text of one event. Absent event, id, and retry are omitted.

```ply
"hi" liveEvent eventToJson  ' => "{\"data\":\"hi\"}"
"hi" liveEvent "price" withEventType "7" withEventId 1000 withRetry eventToJson  ' => "{\"data\":\"hi\",\"event\":\"price\",\"id\":\"7\",\"retry\":1000}"
```

#### `.livePath ( -- Str ) ::`

/live. The WebSocket broadcast channel answers here.

#### `.liveUrl ( Str -- Str ) ::`

http becomes ws, https becomes wss, and the path is /live. Any other text is /live.

```ply
"http://127.0.0.1:9/notes/hello?x=1" liveUrl  ' => "ws://127.0.0.1:9/live"
"https://kit.example/a" liveUrl               ' => "wss://kit.example/live"
```

---

## @plylang/kit/Middleware

Middleware wraps the handler under it. The first middleware in a list is outermost.

### Types

#### `.Middleware ( s. ( ( ( Context s ) -- ( Task Response ) ) -- ( ( Context s ) -- ( Task Response ) ) ) ) -`

Wraps a request handler, transforming its context and/or response.

### Words

#### `.before ( ( ( Context s ) -- ( Context s ) ) -- ( Middleware s ) ) ::`

The handler sees the context this quotation returns.

#### `.after ( ( Response -- Response ) -- ( Middleware s ) ) ::`

The response passes through this quotation on the way out.

#### `.around ( ( ( Context s ) -- ( Response -- Response ) ) -- ( Middleware s ) ) ::`

The context chooses how the response changes.

#### `.shortCircuit ( ( ( Context s ) -- ( Task Response ) ) -- ( Middleware s ) ) ::`

The handler under this middleware does not run.

#### `.whenContext ( ( ( Context s ) -- Bool ) ( Middleware s ) -- ( Middleware s ) ) ::`

The middleware runs only when the predicate returns true for the context.

#### `.forRoute ( Str ( Middleware s ) -- ( Middleware s ) ) ::`

The middleware runs only for the route whose id is this string.

#### `.composeMiddleware ( ( Array ( Middleware s ) ) -- ( Middleware s ) ) ::`

Composes an array of middleware into one; the first element is outermost.

#### `.cors ( -- ( Middleware s ) ) ::`

Any origin may call GET, POST, and OPTIONS. A preflight is 204.

#### `.trailingSlash ( Bool -- ( Middleware s ) ) ::`

True keeps a trailing slash. False removes it. The root stays /.

#### `.etag ( -- ( Middleware s ) ) ::`

GET and HEAD with status 200 and a string body. A matching If-None-Match is 304 with no body.
A request that brought a cookie gets Vary: cookie.

---

## @plylang/kit/Route

A page renders HTML markup. An endpoint answers with a response. A layout wraps the pages under it.
Every page and layout is typed: loaders pass domain values directly to view and head.

### Types

#### `.PageView ( PageView .body ( Html Unit ) .head HeadPatch ) ;`

Rendered body HTML and document head patch returned by a page route.

#### `.LayoutView ( LayoutView .wrap ( ( Html Unit ) -- ( Html Unit ) ) .head HeadPatch ) ;`

Wrapper quotation and document head patch returned by a layout.

#### `.ActionResult ( Respond Response | Render ( LoadResult PageView ) ) ;`

What a method handler returns. Respond goes out unchanged.
Render draws a typed PageView inside the route's layouts.

#### `.Layout ( s. Layout ( ( Context s ) -- ( Task ( LoadResult LayoutView ) ) ) ) ;`

A typed layout loader that produces a LayoutView for wrapping nested routes.

#### `.PageRoute ( s. PageRoute .id Str .pattern Pattern .render ( ( Context s ) -- ( Task ( LoadResult PageView ) ) ) .handlers ( Map Str ( ( Context s ) -- ( Task ActionResult ) ) ) .layouts ( Array ( Layout s ) ) .isStatic Bool .paths ( Maybe ( -- ( Task ( Array ( Map Str Str ) ) ) ) ) ) ;`

Definition of an HTML page route, including pattern, loader/renderer, method handlers, layouts, and static config.

#### `.EndpointRoute ( s. EndpointRoute .id Str .pattern Pattern .handlers ( Map Str ( ( Context s ) -- ( Task ActionResult ) ) ) .isStatic Bool ) ;`

Definition of an API/endpoint route handling specific HTTP methods.

#### `.Route ( s. Page ( PageRoute s ) | Endpoint ( EndpointRoute s ) ) ;`

A Kit route: either an HTML page route or a method-dispatched endpoint route.

### Words

#### `.renderView ( ( Html Unit ) HeadPatch Num -- ActionResult ) ::`

Constructs a Render ActionResult from body HTML, a head patch, and an HTTP status code.

#### `.renderPage ( ( Html Unit ) HeadPatch -- ActionResult ) ::`

Constructs a 200 OK Render ActionResult from body HTML and a head patch.

#### `.renderResult ( ( LoadResult PageView ) -- ActionResult ) ::`

Wraps a LoadResult PageView as an ActionResult.

#### `.methodHandler ( Str ( ( Context s ) -- ( Task ActionResult ) ) -- ( Map Str ( ( Context s ) -- ( Task ActionResult ) ) ) ) ::`

Builds a single-entry method-handler map for an HTTP method name and handler.

#### `.pageFull ( Str ( ( Context s ) -- ( Task ( LoadResult d ) ) ) ( ( Context s ) d -- ( Html Unit ) ) ( ( Context s ) d -- HeadPatch ) -- ( Route s ) ) ::`

Creates a page route with a pattern, async loader, view renderer, and head patch builder.

#### `.pageWith ( Str ( ( Context s ) -- ( Task ( LoadResult d ) ) ) ( ( Context s ) d -- ( Html Unit ) ) -- ( Route s ) ) ::`

Creates a page route with a pattern, async loader, and view renderer (empty head patch).

#### `.page ( Str ( ( Context s ) -- ( Html Unit ) ) -- ( Route s ) ) ::`

Creates a page route from a pattern and synchronous view renderer.

#### `.endpoint ( Str ( Map Str ( ( Context s ) -- ( Task ActionResult ) ) ) -- ( Route s ) ) ::`

Creates an endpoint route from a pattern and a map of HTTP method handlers.

#### `.onMethod ( ( Route s ) Str ( ( Context s ) -- ( Task ActionResult ) ) -- ( Route s ) ) ::`

Registers or replaces an HTTP method handler on a page or endpoint route.

#### `.onGet ( ( Route s ) ( ( Context s ) -- ( Task ActionResult ) ) -- ( Route s ) ) ::`

Registers a GET handler on a route.

#### `.onPost ( ( Route s ) ( ( Context s ) -- ( Task ActionResult ) ) -- ( Route s ) ) ::`

Registers a POST handler on a route.

#### `.onPut ( ( Route s ) ( ( Context s ) -- ( Task ActionResult ) ) -- ( Route s ) ) ::`

Registers a PUT handler on a route.

#### `.onPatch ( ( Route s ) ( ( Context s ) -- ( Task ActionResult ) ) -- ( Route s ) ) ::`

Registers a PATCH handler on a route.

#### `.onDelete ( ( Route s ) ( ( Context s ) -- ( Task ActionResult ) ) -- ( Route s ) ) ::`

Registers a DELETE handler on a route.

#### `.withHead ( ( Route s ) ( ( Context s ) -- HeadPatch ) -- ( Route s ) ) ::`

Overrides or adds head fields on any page route (page, pageWith, or pageFull).

#### `.layoutWith ( ( ( Context s ) -- ( Task ( LoadResult d ) ) ) ( ( Context s ) d ( Html Unit ) -- ( Html Unit ) ) ( ( Context s ) d -- HeadPatch ) -- ( ( Array ( Route s ) ) -- ( Array ( Route s ) ) ) ) ::`

Builds a layout transform with an async loader, body wrapper, and head patch builder.

#### `.layout ( ( ( Context s ) ( Html Unit ) -- ( Html Unit ) ) -- ( ( Array ( Route s ) ) -- ( Array ( Route s ) ) ) ) ::`

Builds a layout transform from a synchronous body wrapper quotation.

#### `.staticRoute ( ( Route s ) -- ( Route s ) ) ::`

Marks a route for static prerendering at build time.

#### `.paths ( ( Route s ) ( -- ( Task ( Array ( Map Str Str ) ) ) ) -- ( Route s ) ) ::`

Addresses of a template that captures. Without them that template is not prerendered.

#### `.routeId ( ( Route s ) -- Str ) ::`

Returns the route's string identifier (its pattern string).

#### `.routePattern ( ( Route s ) -- Pattern ) ::`

Returns the route's compiled Pattern.

---

## @plylang/kit/Auth/Password

PBKDF2-SHA-256 password hashing and constant-time verification using Web Crypto.
Runs identically on Node.js and Cloudflare Workers.

### Types

#### `.PasswordHash ( PasswordHash .salt Str .hash Str .rounds Num ) ;`

Stored PBKDF2-SHA-256 password digest: base64url salt, base64url hash, and iteration count.

### Words

#### `.dummyHash ( -- PasswordHash ) ::`

Returns a fixed dummy PasswordHash for constant-time login checks when a user does not exist.

```ply
dummyHash rounds>> 0 gt  ' => true
```

#### `.hashPassword ( Str -- ( Task ( Either Str PasswordHash ) ) ) ::`

Hashes a plaintext password with a fresh 16-byte random salt (PBKDF2-SHA-256, 40000 rounds).

#### `.verifyPassword ( Str PasswordHash -- ( Task ( Either Str Bool ) ) ) ::`

Verifies a plaintext password against a stored PasswordHash in constant time.

---

## @plylang/kit/Client/Fetch

Cancellable HTTP fetch as a cold Task, lazy Task -> Stream adapter,
and reactive WebSocket / EventSource event streams for browser islands.

### Types

#### `.FetchRequest ( FetchRequest .method Str .url Str .headers ( Map Str Str ) .body ( Maybe Str ) ) ;`

Outgoing client fetch request configuration (method, URL, headers, optional body).

#### `.FetchResponse ( FetchResponse .status Num .ok Bool .body Str ) ;`

Client fetch response containing HTTP status, 2xx ok flag, and text body.

### Words

#### `.getRequest ( Str -- FetchRequest ) ::`

Creates a GET FetchRequest for the given URL.

#### `.postRequest ( Str Str -- FetchRequest ) ::`

Creates a POST FetchRequest for the given URL and request body string.

#### `.withFetchMethod ( FetchRequest Str -- FetchRequest ) ::`

Sets the HTTP method on a FetchRequest.

#### `.withFetchHeader ( FetchRequest Str Str -- FetchRequest ) ::`

Adds or replaces a header on a FetchRequest.

#### `.withFetchBody ( FetchRequest Str -- FetchRequest ) ::`

Sets the body string on a FetchRequest.

#### `.fetchText ( FetchRequest -- ( Task ( Either Str FetchResponse ) ) ) ::`

Fetches a request and returns status, ok flag, and text body (preserving 4xx/5xx responses).

#### `.fetchJsonWith ( FetchRequest -- ( Task ( Either Str Json ) ) ) ::`

Fetches a request as JSON. Non-2xx responses and parse/network errors resolve as Left.

#### `.fetchJson ( Str -- ( Task ( Either Str Json ) ) ) ::`

Convenience GET JSON fetch.

#### `.taskToStream ( ( Task a ) -- ( Stream a ) ) ::`

Converts a cold Task into a lazy subscription-driven Stream.
Reading occurrences (e.g. during SSR) never starts the Task.
Subscribing starts the Task; unsubscribing all listeners cancels it and resets cleanly.

#### `.watchSse ( Str -- ( Stream LiveEvent ) ) ::`

Subscribes lazily to an SSE EventSource endpoint as a reactive Stream LiveEvent.

#### `.watchWebSocket ( Str -- ( Stream LiveEvent ) ) ::`

Subscribes lazily to a WebSocket endpoint as a reactive Stream LiveEvent.

---

## @plylang/kit/Host/Node

A Node HTTP server for a Kit application. port 0 asks the host for a free port.
listen binds 127.0.0.1; listenAt accepts an explicit bind host (e.g. "0.0.0.0").

### Types

#### `.Server () *`

Running Node HTTP server handle.

### Words

#### `.serverPort ( Server -- Num ) **`

Returns the TCP port the server is listening on.

#### `.closeServer ( Server -- ( Effect Unit ) ) **`

Returns an Effect that closes the server and stops accepting connections.

#### `.listenAt ( ( App s ) Str Num -- ( Task ( Either Str Server ) ) ) ::`

Binds on an explicit host and port.

#### `.listen ( ( App s ) Num -- ( Task ( Either Str Server ) ) ) ::`

Binds on 127.0.0.1 and the given port.

---

## @plylang/kit/Host/Worker

Cloudflare Worker fetch adapter for a Kit App.
Nothing for pages leaves every page live (as in wrangler dev).
fetch serves the recorded static prefix from the platform ASSETS binding and does not touch disk.
This module does not import the Node listener, fs, or the page build.

### Types

#### `.WorkerHandler () *`

Cloudflare Worker export object exposing a fetch handler.

### Words

#### `.worker ( ( App s ) StaticManifest -- WorkerHandler ) ::`

Builds a WorkerHandler from an App and StaticManifest.

---

## @plylang/kit/Html/Document

A document is a head and the rendered body.
A HeadPatch field that is Replace replaces the one outside it. Keep leaves it unchanged.
title is a Maybe. Nothing is a value: it clears the outer title.
The style blocks and scripts come from the DOM walk in Html/Render.

### Types

#### `.Head ( Head .title ( Maybe Str ) .meta ( Array ( Map Str Str ) ) .link ( Array ( Map Str Str ) ) .lang Str .dir Str ) ;`

Resolved document head metadata: title, meta tags, link tags, lang, and dir.

#### `.FieldUpdate ( a. Keep | Replace a ) ;`

Partial field update: Keep leaves the outer value unchanged; Replace overrides it.

#### `.HeadPatch ( HeadPatch .title ( FieldUpdate ( Maybe Str ) ) .meta ( FieldUpdate ( Array ( Map Str Str ) ) ) .link ( FieldUpdate ( Array ( Map Str Str ) ) ) .lang ( FieldUpdate Str ) .dir ( FieldUpdate Str ) ) ;`

Partial update to a document Head; each field either keeps or replaces the outer value.

#### `.RenderedHtml ( RenderedHtml .body Str .style Str .scripts ( Array Str ) ) ;`

Rendered HTML body string paired with collected style markup and script URLs.

### Words

#### `.escapeText ( Str -- Str ) ::`

Escapes &, <, >, and " for safe inclusion in HTML text and attribute values.

#### `.renderDocument ( Head RenderedHtml -- Str ) ::`

Renders the complete HTML document with styles and the client hydration script.

```ply
defaultHead "<p>hi</p>" rawHtml renderDocument "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" contains  ' => true
```

#### `.defaultHead ( -- Head ) ::`

Language is en. Title and direction are empty.

#### `.applyHeadPatch ( Head HeadPatch -- Head ) ::`

Applies a HeadPatch onto a Head, replacing only fields marked Replace.

#### `.mergePatch ( HeadPatch HeadPatch -- HeadPatch ) ::`

Combines two patches. Replace fields in the second patch override the first.

```ply
defaultHead "Old" headTitle "New" headTitle mergePatch applyHeadPatch "" rawHtml renderDocument "<title>New</title>" contains  ' => true
```

#### `.emptyPatch ( -- HeadPatch ) ::`

Returns a HeadPatch that keeps every head field unchanged.

#### `.noHead ( ( Context s ) -- HeadPatch ) ::`

Context-ignoring head builder that returns an empty HeadPatch.

#### `.headTitle ( Str -- HeadPatch ) ::`

Builds a HeadPatch that sets the document title.

```ply
defaultHead "A < B" headTitle applyHeadPatch "" rawHtml renderDocument "<title>A &lt; B</title>" contains  ' => true
```

#### `.headWith ( Str ( Array ( Map Str Str ) ) ( Array ( Map Str Str ) ) -- HeadPatch ) ::`

Title, meta, and links. Language and direction stay as they were.

#### `.clearHeadTitle ( -- HeadPatch ) ::`

Builds a HeadPatch that clears any outer document title.

```ply
defaultHead "Outer" headTitle applyHeadPatch clearHeadTitle applyHeadPatch "" rawHtml renderDocument "<title>" contains  ' => false
```

#### `.headMetas ( ( Array ( Map Str Str ) ) -- HeadPatch ) ::`

Builds a HeadPatch that replaces the document's `<meta>` tags.

#### `.headLinks ( ( Array ( Map Str Str ) ) -- HeadPatch ) ::`

Builds a HeadPatch that replaces the document's `<link>` tags.

#### `.htmlLang ( Str -- HeadPatch ) ::`

Builds a HeadPatch that sets the `<html lang="...">` attribute.

```ply
defaultHead "fr" htmlLang applyHeadPatch "rtl" htmlDir applyHeadPatch "" rawHtml renderDocument "lang=\"fr\"" contains  ' => true
```

#### `.htmlDir ( Str -- HeadPatch ) ::`

Builds a HeadPatch that sets the `<html dir="...">` attribute.

```ply
defaultHead "rtl" htmlDir applyHeadPatch "" rawHtml renderDocument " dir=\"rtl\"" contains  ' => true
```

#### `.metaTag ( Str Str -- ( Map Str Str ) ) ::`

Builds a `<meta name="..." content="...">` map.

#### `.metaProp ( Str Str -- ( Map Str Str ) ) ::`

Builds a `<meta property="..." content="...">` map.

#### `.linkTag ( Str Str -- ( Map Str Str ) ) ::`

Builds a `<link rel="..." href="...">` map.

#### `.stylesheet ( Str -- ( Map Str Str ) ) ::`

Builds a `<link rel="stylesheet" href="...">` map.

#### `.renderHtml ( ( Html v ) -- RenderedHtml ) ::`

Renders the Html view and gathers its CSS styles from the class names it wears.

#### `.rawHtml ( Str -- RenderedHtml ) ::`

A body that is already markup, with no collected CSS styles.

---

## @plylang/kit/Html/Fragment

A partial HTML fragment of the page. fragment names it; swapTarget aims a link or form at it.
The name is 1 to 64 characters: letters, digits, _, and -. A name outside that is ignored.
replace is the default, so swapTarget writes no mode. appendTo and prependTo write data-kit-mode.
The request header kit-part asks for that fragment. The browser swaps the node.

### Words

#### `.isValidFragmentName ( Str -- Bool ) ::`

A fragment name the header and attributes will accept.

```ply
"note" isValidFragmentName  ' => true
"a b" isValidFragmentName   ' => false
```

#### `.findFragment ( ( Html v ) Str -- ( Maybe ( Html Unit ) ) ) ::`

The element named by data-kit-part. The element is checked before its children.

#### `.renderFragment ( ( Html v ) Str -- ( Maybe Str ) ) ::`

The fragment's rendered markup. Nothing means this view has no element by that name.

```ply
p "one" text "note" fragment div swap child "note" renderFragment  ' => "<p data-kit-part=\"note\">one</p>" Just
p "one" text "note" fragment "other" renderFragment  ' => Nothing
```

#### `.fragment ( HasAttr a => a Str -- a ) ::`

Marks an element as a named partial fragment (data-kit-part).

```ply
p "one" text "note" fragment render "<p data-kit-part=\"note\">one</p>" equal  ' => true
```

#### `.swapTarget ( HasAttr a => a Str -- a ) ::`

Aims a form or link at a named fragment (data-kit-into). Replacement writes no mode attribute.

```ply
form "note" swapTarget render "data-kit-into=\"note\"" contains  ' => true
```

#### `.appendTo ( HasAttr a => a Str -- a ) ::`

The response is inserted after the fragment's children.

```ply
a "feed" appendTo render "data-kit-mode=\"append\"" contains  ' => true
```

#### `.prependTo ( HasAttr a => a Str -- a ) ::`

The response is inserted before the fragment's children.

```ply
a "feed" prependTo render "data-kit-mode=\"prepend\"" contains  ' => true
```

#### `.requestedFragment ( Request -- ( Maybe Str ) ) ::`

The fragment this request asks for. An absent or unacceptable header is Nothing.

```ply
"GET" "/" emptyMap "kit-part" "note" insert "" requestOf requestedFragment  ' => "note" Just
"GET" "/" emptyMap "kit-part" "no pe" insert "" requestOf requestedFragment  ' => Nothing
```

---

## @plylang/kit/Html/Island

The boundary the page holds. The module path is the island.
data-props is written first, then data-island, on the view the author built.

### Words

#### `.island ( HasAttr a => b a Str -- a ) ::`

The value under, the view, and the module path on top.
data-props is written first. data-island keeps the module path.

---

## @plylang/kit/Html/Style

Bridge helpers connecting @plylang/css classes with @plylang/dom elements and reactive Views.

### Words

#### `.classed ( a. HasAttr a => a Class -- a ) ::`

Attaches a @plylang/css Class to any @plylang/dom element or View via its class attribute (merging with existing classes).

#### `.classes ( a. HasAttr a => a ( Array Class ) -- a ) ::`

Attaches an array of @plylang/css Classes to any @plylang/dom element or View in a single merged class attribute.

#### `.bindCssClass ( ( Behavior s ) ( View a ) ( s -- Bool ) Class -- ( Behavior s ) ( View a ) ) ::`

Reactively toggles a @plylang/css Class on a @plylang/dom View whenever the predicate changes.

---

## @plylang/kit/Http/Context

One request, after the route has claimed it. state is the typed application state.
live is this request's channel. On Node that channel is the one process channel.
On a worker that bound KIT_LIVE it is that object.
env is the platform bindings. On Node the map is empty.

### Types

#### `.Context ( s. Context .method Str .url Str .path Str .params ( Map Str Str ) .query ( Map Str Str ) .headers ( Map Str Str ) .cookies ( Map Str Str ) .request Request .routeId Str .state s .client ( Maybe Str ) .live LiveBroker .env Bindings ) ;`

Per-request context passed to route loaders, views, actions, and middleware.

### Words

#### `.contextOf ( Request s -- ( Context s ) ) ::`

Constructs a Context from a Request and initial application state.

#### `.param ( ( Context s ) Str -- ( Maybe Str ) ) ::`

Looks up a captured route parameter by name.

#### `.paramOr ( ( Context s ) Str Str -- Str ) ::`

Looks up a captured route parameter by name, falling back to a default string.

#### `.queryParam ( ( Context s ) Str -- ( Maybe Str ) ) ::`

Looks up a URL query parameter by name.

#### `.queryOr ( ( Context s ) Str Str -- Str ) ::`

Looks up a URL query parameter by name, falling back to a default string.

#### `.reqHeader ( ( Context s ) Str -- ( Maybe Str ) ) ::`

Looks up a request header by name (case-insensitive).

#### `.reqCookie ( ( Context s ) Str -- ( Maybe Str ) ) ::`

Looks up a request cookie by name.

#### `.readBodyForm ( ( Context s ) -- ( Task ( Either Str ( Map Str Str ) ) ) ) ::`

Reads and parses the request body as application/x-www-form-urlencoded fields.

#### `.readBodyJson ( ( Context s ) -- ( Task ( Either Str Json ) ) ) ::`

Reads and parses the request body as JSON.

#### `.readBodyText ( ( Context s ) -- ( Task ( Either Str Str ) ) ) ::`

Reads the request body as UTF-8 text.

---

## @plylang/kit/Http/Cookie

A session cookie. Path /, httpOnly, secure, and SameSite lax, until a word changes one of those.

### Types

#### `.SameSite ( SameSiteLax | SameSiteStrict | SameSiteNone ) ;`

SameSite attribute for an HTTP Set-Cookie header.

#### `.Cookie ( Cookie .name Str .value Str .path Str .httpOnly Bool .secure Bool .sameSite SameSite .maxAge ( Maybe Num ) ) ;`

HTTP response cookie configuration for Set-Cookie headers.

### Words

#### `.cookie ( Str Str -- Cookie ) ::`

Creates a Cookie with Path=/, HttpOnly, Secure, and SameSite=lax.

#### `.withMaxAge ( Cookie Num -- Cookie ) ::`

Sets the Max-Age attribute (in seconds) on a Cookie.

#### `.withCookiePath ( Cookie Str -- Cookie ) ::`

Sets the Path attribute on a Cookie.

#### `.allowJsCookie ( Cookie -- Cookie ) ::`

Clears the HttpOnly flag so client-side JavaScript can read the cookie.

#### `.allowHttpCookie ( Cookie -- Cookie ) ::`

Clears the Secure flag so the cookie may be sent over plain HTTP.

#### `.withSameSite ( Cookie SameSite -- Cookie ) ::`

Sets the SameSite policy on a Cookie.

```ply
"sid" "abc" cookie SameSiteStrict withSameSite serializeCookie "SameSite=strict" contains  ' => true
```

#### `.expireCookie ( Str -- Cookie ) ::`

Creates a cookie with an empty value and Max-Age=0 to delete it in the browser.

#### `.isHttps ( Str -- Bool ) ::`

Returns true when a URL string starts with "https:".

```ply
"https://kruzhok.cc/" isHttps     ' => true
"http://localhost:8787/" isHttps  ' => false
```

#### `.clearCookie ( Str Bool -- Cookie ) ::`

Creates an expired cookie for the given name, clearing the Secure flag when secure is false.

```ply
"sid" false clearCookie serializeCookie "Secure" contains  ' => false
```

#### `.signValue ( Str Str -- Str ) ::`

HMAC-SHA-256 (subject-first: value, then secret). The value and the signature sit in one string, separated by a dot.

#### `.verifyValue ( Str Str -- ( Maybe Str ) ) ::`

The value, when the signature is ours (subject-first: signed string, then secret). A broken one is empty.

```ply
"abc" "secret" signValue "secret" verifyValue "" fromMaybe  ' => "abc"
"abc" "secret" signValue "other" verifyValue "" fromMaybe  ' => ""
```

#### `.signedCookie ( Cookie Str -- Cookie ) ::`

The same cookie, with the value signed by this secret.

```ply
"sid" "abc" cookie "secret" signedCookie serializeCookie "HttpOnly" contains  ' => true
```

#### `.verifySignedCookie ( Request Str Str -- ( Maybe Str ) ) ::`

The cookie of this name, synchronously verified with this secret.

#### `.issueSignedCookie ( Str Str Str Num Bool -- Cookie ) ::`

Builds a signed HttpOnly cookie: ( name value secret maxAgeSeconds secure -- Cookie ).

```ply
"sid" "u1" "sec" 3600 true issueSignedCookie serializeCookie "Max-Age=3600" contains  ' => true
```

#### `.readSignedCookie ( Request Str Str -- ( Maybe Str ) ) ::`

Reads and verifies a signed cookie, returning Nothing when the secret is empty.

```ply
"GET" "https://kit.local/" emptyMap "cookie" "sid=u1.bad" insert "" requestOf "sid" "" readSignedCookie "" fromMaybe  ' => ""
"sid" "u1" "sec" 3600 true issueSignedCookie value>> "sid=" swap concat emptyMap "cookie" rot insert "GET" "https://kit.local/" rot "" requestOf "sid" "sec" readSignedCookie "" fromMaybe  ' => "u1"
```

#### `.serializeCookie ( Cookie -- Str ) ::`

Serializes a Cookie into a Set-Cookie header value string.

---

## @plylang/kit/Http/Form

Form, query-string, and route parameter extraction helpers.

### Types

#### `.FormMap ( ( Map Str Str ) ) -`

Map of decoded URL-encoded form fields (first value per key).

### Words

#### `.firstField ( FormMap Str -- Str ) ::`

Looks up a form field by name, returning "" when absent.

```ply
emptyMap "user" "ada" insert "user" firstField  ' => "ada"
emptyMap "user" firstField                      ' => ""
```

#### `.trimmedField ( FormMap Str -- Str ) ::`

Looks up a form field and trims leading and trailing whitespace.

```ply
emptyMap "user" "  ada \n" insert "user" trimmedField  ' => "ada"
```

#### `.hasField ( FormMap Str -- Bool ) ::`

Returns true when a form field is present and non-empty.

```ply
emptyMap "agree" "1" insert "agree" hasField  ' => true
emptyMap "agree" "" insert "agree" hasField   ' => false
```

#### `.queryField ( Request Str -- Str ) ::`

Looks up a URL query parameter on a Request, returning "" when absent.

```ply
"GET" "https://kit.local/?lang=ja" emptyMap "" requestOf "lang" queryField  ' => "ja"
```

#### `.paramAt ( ( Context s ) Str -- Str ) ::`

Looks up a matched route path parameter on a Context, returning "" when absent.

---

## @plylang/kit/Http/Json

JSON the host already understands. A record, a list, a string, a number, a bool, or null.

### Types

#### `.Json () *`

Opaque host JSON value (object, array, string, number, boolean, or null).

### Words

#### `.jsonFromStr ( Str -- ( Maybe Json ) ) **`

Parses a JSON string, returning Nothing if parsing fails.

#### `.strFromJson ( Json -- Str ) **`

Serializes a Json value to a JSON string.

#### `.emptyJson ( -- Json ) **`

Returns an empty JSON object ({}).

#### `.strJson ( Str -- Json ) **`

Wraps a string as a Json value.

#### `.numJson ( Num -- Json ) **`

Wraps a number as a Json value.

#### `.boolJson ( Bool -- Json ) **`

Wraps a boolean as a Json value.

#### `.nullJson ( -- Json ) **`

Returns the JSON null value.

#### `.arrayJson ( ( Array Json ) -- Json ) **`

Wraps an array of Json values as a JSON array.

#### `.arrayOfJson ( Json -- ( Array Json ) ) **`

Extracts the elements of a JSON array (empty array if not a JSON array).

#### `.entriesOfJson ( Json -- ( Array ( Entry Str Json ) ) ) **`

Extracts key/value entries of a JSON object (empty array if not a JSON object).

#### `.atJson ( Json Str -- ( Maybe Json ) ) **`

Looks up a field by key on a JSON object.

#### `.strOfJson ( Json -- ( Maybe Str ) ) **`

Extracts a string if the Json value is a JSON string.

#### `.numOfJson ( Json -- ( Maybe Num ) ) **`

Extracts a number if the Json value is a JSON number.

#### `.boolOfJson ( Json -- ( Maybe Bool ) ) **`

Extracts a boolean if the Json value is a JSON boolean.

#### `.isNullJson ( Json -- Bool ) **`

Returns true if the Json value is JSON null.

#### `.insertJson ( Json Str Json -- Json ) **`

Returns a new JSON object with the given key set to the given Json value.

#### `.putStr ( Json Str Str -- Json ) ::`

Sets a string property on a JSON object.

#### `.putNum ( Json Str Num -- Json ) ::`

Sets a numeric property on a JSON object.

#### `.putBool ( Json Str Bool -- Json ) ::`

Sets a boolean property on a JSON object.

#### `.strAt ( Json Str -- Str ) ::`

Reads a string property from a JSON object, defaulting to "".

```ply
emptyJson "name" "ada" putStr "name" strAt  ' => "ada"
```

#### `.maybeStrAt ( Json Str -- ( Maybe Str ) ) ::`

Reads a non-empty string property from a JSON object, returning Nothing if absent, null, or "".

```ply
emptyJson "bio" "" putStr "bio" maybeStrAt "" fromMaybe  ' => ""
emptyJson "bio" "hi" putStr "bio" maybeStrAt "" fromMaybe  ' => "hi"
```

#### `.numAt ( Json Str -- Num ) ::`

Reads a numeric property from a JSON object, defaulting to 0.

#### `.boolAt ( Json Str -- Bool ) ::`

Reads a boolean property from a JSON object, defaulting to false.

#### `.boolNumAt ( Json Str -- Bool ) ::`

Reads a SQLite-style numeric boolean (0 = false, non-zero = true) from a JSON object.

```ply
emptyJson "private" 1 putNum "private" boolNumAt  ' => true
emptyJson "private" 0 putNum "private" boolNumAt  ' => false
```

---

## @plylang/kit/Http/Request

What arrived. Request is a plain Ply record; headers are stored lowercase.

### Types

#### `.Bindings () *`

What the platform bound. On Node the map is empty.

#### `.Request ( Request .method Str .url Str .headers ( Map Str Str ) .body ( Task ( Either Str Str ) ) .client ( Maybe Str ) .env Bindings .csrfToken ( Maybe Str ) ) ;`

Incoming HTTP request with method, URL, lowercase headers, lazy body task, client IP, bindings, and CSRF token.

### Words

#### `.emptyBindings ( -- Bindings ) **`

Returns an empty platform Bindings map.

#### `.bindingStr ( Bindings Str -- Str ) **`

Reads a string binding (such as a secret or env var) from Bindings, returning "" if absent.

```ply
emptyBindings "SESSION_SECRET" bindingStr  ' => ""
```

#### `.hasBinding ( Bindings Str -- Bool ) **`

Returns true when a non-null binding with the given name exists in Bindings.

```ply
emptyBindings "DB" hasBinding  ' => false
```

#### `.requestOf ( Str Str ( Map Str Str ) Str -- Request ) ::`

Constructs an in-memory Request from method, URL, headers map, and body string.

#### `.hostRequest ( Str Str ( Array ( Entry Str Str ) ) Str ( Maybe Str ) Bindings -- Request ) ::`

Constructs a Request from raw host inputs (used by Node Serve and Cloudflare Worker).

#### `.methodOf ( Request -- Str ) ::`

Returns the HTTP method of a Request.

#### `.urlOf ( Request -- Str ) ::`

Returns the full URL string of a Request.

#### `.requestHeaders ( Request -- ( Map Str Str ) ) ::`

Returns the lowercase header map of a Request.

#### `.requestHeader ( Request Str -- ( Maybe Str ) ) ::`

Looks up a request header by name (case-insensitive).

#### `.clientOf ( Request -- ( Maybe Str ) ) ::`

Returns the client address of a Request, if known.

#### `.bindingsOf ( Request -- Bindings ) ::`

Returns the platform Bindings attached to a Request.

#### `.pathOf ( Request -- Str ) ::`

Extracts the normalized pathname component from a Request URL.

```ply
"GET" "https://kit.local:8080/notes/hi?a=1#top" emptyMap "" requestOf pathOf  ' => "/notes/hi"
"GET" "https://kit.local?a=1" emptyMap "" requestOf pathOf  ' => "/"
```

#### `.parseFormUrlEncoded ( Str -- ( Map Str Str ) ) ::`

The first copy of a name stays. + in a value is a space. The name is only percent-decoded.

```ply
"a=1&a=2&b=c+d" parseFormUrlEncoded "b" lookup "" fromMaybe  ' => "c d"
"a%20b=c%2Bd" parseFormUrlEncoded "a b" lookup "" fromMaybe  ' => "c+d"
```

#### `.queryOf ( Request -- ( Map Str Str ) ) ::`

Parses the URL query string of a Request into a key/value map.

```ply
"GET" "/search?x=2&x=3" emptyMap "" requestOf queryOf "x" lookup "" fromMaybe  ' => "2"
```

#### `.requestCookies ( Request -- ( Map Str Str ) ) ::`

Parses the Cookie header of a Request into a key/value map.

```ply
"GET" "http://kit.local/" emptyMap "cookie" " a=b%20c; a=no" insert "" requestOf requestCookies "a" lookup "" fromMaybe  ' => "b c"
```

#### `.readText ( Request -- ( Task ( Either Str Str ) ) ) ::`

The body as text.

#### `.readJson ( Request -- ( Task ( Either Str Json ) ) ) ::`

Reads and parses the Request body as JSON.

#### `.readForm ( Request -- ( Task ( Either Str ( Map Str Str ) ) ) ) ::`

Reads and parses the Request body as URL-encoded form fields.

---

## @plylang/kit/Http/Response

A response on the wire. Data is not one of these: by then the page is markup.
cookies are the Set-Cookie lines. The host writes them as they are.

### Types

#### `.Bytes () *`

Opaque binary byte buffer returned by binary HTTP responses.

#### `.TextBody ( TextBody .status Num .headers ( Map Str Str ) .cookies ( Array Str ) .type Str .body Str ) ;`

Payload of a UTF-8 text HTTP response.

#### `.BinaryBody ( BinaryBody .status Num .headers ( Map Str Str ) .cookies ( Array Str ) .type Str .bytes Bytes ) ;`

Payload of a binary HTTP response.

#### `.RedirectBody ( RedirectBody .status Num .location Str .headers ( Map Str Str ) .cookies ( Array Str ) ) ;`

Payload of an HTTP redirect response.

#### `.ErrorBody ( ErrorBody .status Num .message Str .headers ( Map Str Str ) .cookies ( Array Str ) ) ;`

Payload of a structured HTTP error response.

#### `.StreamBody ( StreamBody .status Num .headers ( Map Str Str ) .cookies ( Array Str ) .heartbeatMs Num .channelId ChannelId .replayBody Str ) ;`

Payload of a streaming Server-Sent Events HTTP response.

#### `.Response ( TextResponse TextBody | Binary BinaryBody | Redirect RedirectBody | ErrorResponse ErrorBody | StreamResponse StreamBody ) ;`

HTTP response value produced by Kit handlers and middleware.

#### `.WireResponse ( WireText .status Num .headers ( Array ( Entry Str Str ) ) .cookies ( Array Str ) .body Str | WireBytes .status Num .headers ( Array ( Entry Str Str ) ) .cookies ( Array Str ) .bytes Bytes | WireStream .status Num .headers ( Array ( Entry Str Str ) ) .cookies ( Array Str ) .heartbeatMs Num .channelId ChannelId .replayBody Str ) ;`

The value the host writes. The type and the location are already headers. WireStream is the open channel.

### Words

#### `.body ( Str Str -- Response ) ::`

Creates a 200 OK text Response with the given content-type and body string.

#### `.bodyBytes ( Str Bytes -- Response ) ::`

Creates a 200 OK binary Response with the given content-type and Bytes payload.

#### `.json ( Json -- Response ) ::`

Creates a 200 OK application/json Response serialized from a Json value.

```ply
"hi" strJson json bodyOf  ' => "\"hi\""
```

#### `.text ( Str -- Response ) ::`

Creates a 200 OK text/plain Response.

```ply
"hi" text statusOf show  ' => "200"
"hi" text bodyOf         ' => "hi"
```

#### `.html ( Str -- Response ) ::`

Creates a 200 OK text/html Response.

#### `.noContent ( -- Response ) ::`

Creates a 204 No Content Response with an empty body.

#### `.redirectTo ( Str Num -- Response ) ::`

Creates a redirect Response to the given location with the given status code (defaults to 303 if not a valid redirect code).

```ply
"/next" 301 redirectTo statusOf show  ' => "301"
```

#### `.redirect ( Str -- Response ) ::`

Creates a 303 See Other redirect Response to the given location.

```ply
"/next" redirect statusOf show  ' => "303"
```

#### `.errorResponse ( Num Str -- Response ) ::`

Creates an ErrorResponse with the given HTTP status code and message.

```ply
400 "no" errorResponse bodyOf  ' => "no"
```

#### `.withStatus ( Response Num -- Response ) ::`

Sets the HTTP status code on a Response.

#### `.withHeader ( Response Str Str -- Response ) ::`

Sets a header (lowercased name) on a Response.

```ply
"ok" text "X-A" "1" withHeader "x-a" responseHeader "" fromMaybe  ' => "1"
```

#### `.hasCookie ( Response Str -- Bool ) ::`

Returns true if the Response already sets a cookie with the given name.

#### `.withCookie ( Response Cookie -- Response ) ::`

Appends a serialized Set-Cookie header to a Response.

```ply
"ok" text "sid" "abc" cookie withCookie "sid" hasCookie  ' => true
```

#### `.vary ( Response Str -- Response ) ::`

Appends a header name to the Response Vary header.

```ply
"ok" text "accept" vary "en" vary "vary" responseHeader "" fromMaybe  ' => "accept, en"
```

#### `.statusOf ( Response -- Num ) ::`

Returns the HTTP status code of a Response.

#### `.responseHeader ( Response Str -- ( Maybe Str ) ) ::`

Looks up a response header by name (case-insensitive).

#### `.bodyOf ( Response -- Str ) ::`

Extracts the text body, redirect location, or error message from a Response (empty for binary/stream).

#### `.stripBody ( Response -- Response ) ::`

A HEAD response keeps the headers and sends no body.
An open stream becomes an empty document of the same status. No listener is attached.

```ply
"ok" text stripBody bodyOf  ' => ""
```

#### `.toWireResponse ( Response -- WireResponse ) ::`

Headers carry the type and the location. The host writes the bytes and the stream.

---

## @plylang/kit/Live/Sse

An application SSE channel. The path is chosen and is not /live.
The response stays open. The host writes events to whoever is listening.
A comment heartbeat keeps the connection from looking idle. The default is 15 seconds.
Zero and below send no heartbeat. withReplay supplies what a reconnecting browser missed.
Without that, an event sent while nobody was listening is gone.
Copies of a channel hold its ChannelId. The listeners live under that id.

### Types

#### `.SseChannel ( SseChannel .path Str .heartbeatMs Num .replay ( Maybe ( ( Maybe Str ) -- ( Array LiveEvent ) ) ) .channelId ChannelId ) ;`

The path, the heartbeat, the replay callback, and the id the host listens on.
withHeartbeat and withReplay copy this record. Both hold the same channelId.

### Words

#### `.sseChannel ( Str -- SseChannel ) ::`

The path is required. /live belongs to the WebSocket channel.

#### `.withHeartbeat ( SseChannel Num -- SseChannel ) ::`

How often a comment heartbeat is written, in milliseconds. Zero and below write none.

#### `.withReplay ( SseChannel ( ( Maybe Str ) -- ( Array LiveEvent ) ) -- SseChannel ) ::`

What a browser missed, from the last id it saw. Nothing means it saw nothing.

#### `.formatSseEvent ( LiveEvent -- Str ) ::`

One event as SSE text. event, id, and retry come first. data is one line each.

```ply
"hi" liveEvent formatSseEvent  ' => "data: hi\n\n"
"comments" liveEvent "kit-part" withEventType "184" withEventId 1500 withRetry formatSseEvent  ' => "event: kit-part\nid: 184\nretry: 1500\ndata: comments\n\n"
```

#### `.sseResponse ( SseChannel ( Maybe Str ) -- Response ) ::`

The open SSE response. replayBody is the text a reconnecting browser missed.

```ply
"/updates" sseChannel Nothing sseResponse statusOf show  ' => "200"
"/updates" sseChannel Nothing sseResponse "content-type" responseHeader  ' => "text/event-stream; charset=utf-8" Just
```

#### `.lastEventId ( Request -- ( Maybe Str ) ) ::`

Reads the Last-Event-ID header from a Request, returning Nothing when absent or blank.

```ply
"GET" "/" emptyMap "last-event-id" "184" insert "" requestOf lastEventId  ' => "184" Just
"GET" "/" emptyMap "" requestOf lastEventId  ' => Nothing
```

#### `.sseRoute ( SseChannel -- ( Route s ) ) ::`

GET route for this SSE channel.

#### `.publishSse ( SseChannel LiveEvent -- ( Effect Unit ) ) ::`

Returns an Effect that publishes a LiveEvent to all active listeners on an SseChannel.

#### `.sendInvalidate ( SseChannel Str -- ( Effect Unit ) ) ::`

Sends a kit-part fragment invalidation event on this SSE channel.

---

## @plylang/kit/Middleware/Csp

Content-Security-Policy builder. The four secure defaults stay unless replaced.
setDirective replaces a directive; allowDirective / allowScript / allowStyle append to an existing
directive so dev import-map script hashes are preserved.
reportOnly writes the report-only header. Directives are sorted so one policy is one string.

### Types

#### `.CspPolicy ( CspPolicy .rules ( Map Str Str ) .report Bool ) ;`

Content-Security-Policy directive map and report-only flag.

### Words

#### `.defaultCsp ( -- CspPolicy ) ::`

The four defaults, and the dev import map hash when one was defined.

#### `.setDirective ( CspPolicy Str Str -- CspPolicy ) ::`

The directive name is under the value. Replaces any previous value for that directive.

#### `.allowDirective ( CspPolicy Str Str -- CspPolicy ) ::`

Appends tokens to an existing directive (or creates it if absent). Preserves dev script hashes.

#### `.allowScript ( CspPolicy Str -- CspPolicy ) ::`

Appends a source token to the script-src directive.

```ply
defaultCsp "script-src" "'self'" setDirective "https://cdn.example" allowScript rules>> "script-src" lookup "" fromMaybe  ' => "'self' https://cdn.example"
```

#### `.allowStyle ( CspPolicy Str -- CspPolicy ) ::`

Appends a source token to the style-src directive.

```ply
defaultCsp "'self' 'unsafe-inline'" allowStyle rules>> "style-src" lookup "" fromMaybe  ' => "'self' 'unsafe-inline'"
```

#### `.reportOnly ( CspPolicy -- CspPolicy ) ::`

Uses the report-only header instead of the enforcing one.

#### `.csp ( CspPolicy -- ( Middleware s ) ) ::`

Middleware that writes this CSP policy header on the response.

---

## @plylang/kit/Middleware/Csrf

CSRF double-submit protection. Cookie: kit-csrf. Form field: _csrf. Header: kit-csrf.

### Types

#### `.CsrfConfig ( CsrfConfig .origin ( Maybe Str ) .checkOrigin Bool .secure Bool ) ;`

Configuration for CSRF protection: optional trusted origin, origin check flag, and Secure cookie flag.

### Words

#### `.defaultCsrf ( -- CsrfConfig ) ::`

Default CsrfConfig: checks Origin against request origin and requires a Secure cookie.

#### `.withTrustedOrigin ( CsrfConfig Str -- CsrfConfig ) ::`

Compare Origin with this site, not with the request's own origin.

#### `.skipOriginCheck ( CsrfConfig -- CsrfConfig ) ::`

A foreign Origin is allowed.

#### `.allowInsecureCookie ( CsrfConfig -- CsrfConfig ) ::`

The cookie may travel over plain HTTP.

#### `.csrfToken ( Request -- ( Maybe Str ) ) ::`

The token just issued, or the one the browser brought. Empty until CSRF middleware has seen the request.

```ply
"GET" "/" emptyMap "cookie" "kit-csrf=abc" insert "" requestOf csrfToken "" fromMaybe  ' => "abc"
```

#### `.csrfField ( Request -- ( Html Unit ) ) ::`

The hidden _csrf input field. Value is empty until CSRF middleware has issued a token.

```ply
"GET" "/" emptyMap "" requestOf csrfField render "name=\"_csrf\"" contains  ' => true
```

#### `.csrfWith ( CsrfConfig -- ( Middleware s ) ) ::`

Builds CSRF protection Middleware using a custom CsrfConfig.

#### `.csrfMiddleware ( -- ( Middleware s ) ) ::`

The default CSRF middleware. Origin is checked and the cookie requires HTTPS.

---

## @plylang/kit/Route/App

One service. routes is the table. state reads each request into typed state s.
middleware runs outermost first. earlyHandlers answer from the request alone, before state.
error renders the failure body as Html Unit. head replaces fields of the document head.

### Types

#### `.EarlyHandler ( ( Request -- ( Task ( Maybe Response ) ) ) ) -`

An early handler that inspects only the raw Request. Nothing means the request continues.

#### `.App ( s. App .routes ( Array ( Route s ) ) .state ( Request -- ( Task s ) ) .middleware ( Array ( Middleware s ) ) .error ( ( Context s ) Num Str -- ( Html Unit ) ) .head ( ( Context s ) -- HeadPatch ) .earlyHandlers ( Array EarlyHandler ) ) ;`

Complete Kit web application definition: routes, state builder, middleware, error view, head patch, and early handlers.

### Words

#### `.applicationWith ( ( Array ( Route s ) ) ( Request -- ( Task s ) ) -- ( App s ) ) ::`

Builds an application with typed per-request state s.

#### `.application ( ( Array ( Route Unit ) ) -- ( App Unit ) ) ::`

Builds an application with no per-request state (Unit).

#### `.withMiddleware ( ( App s ) ( Array ( Middleware s ) ) -- ( App s ) ) ::`

Sets the middleware stack (outermost first) on an App.

#### `.withError ( ( App s ) ( ( Context s ) Num Str -- ( Html Unit ) ) -- ( App s ) ) ::`

Sets the custom error page renderer on an App.

#### `.withAppHead ( ( App s ) ( ( Context s ) -- HeadPatch ) -- ( App s ) ) ::`

Sets the application-wide HeadPatch builder on an App.

#### `.withEarlyHandlers ( ( App s ) ( Array EarlyHandler ) -- ( App s ) ) ::`

Sets early request handlers that run before state loading and routing on an App.

---

## @plylang/kit/Route/Flow

Monadic request pipelines for page loads (Task (LoadResult a)) and method actions (Task (Either ActionResult a)).
Short-circuits redirects and errors automatically so route handlers read top-to-bottom.

### Words

#### `.loadOk ( a -- ( Task ( LoadResult a ) ) ) ::`

Lifts a value into a succeeded 200 OK LoadResult Task.

#### `.loadRedirect ( Str -- ( Task ( LoadResult a ) ) ) ::`

Returns a 303 redirect LoadResult Task for the given location.

#### `.loadError ( Num Str -- ( Task ( LoadResult a ) ) ) ::`

Returns an error LoadResult Task with the given HTTP status code and message.

#### `.loadServerError ( -- ( Task ( LoadResult a ) ) ) ::`

Returns a 500 Internal Server Error LoadResult Task.

#### `.loadNotFound ( Str -- ( Task ( LoadResult a ) ) ) ::`

Returns a 404 Not Found LoadResult Task with the given message.

#### `.loadForbidden ( Str -- ( Task ( LoadResult a ) ) ) ::`

Returns a 403 Forbidden LoadResult Task with the given message.

#### `.orHttpError ( ( Task ( Either e a ) ) Num Str -- ( Task ( LoadResult a ) ) ) ::`

Converts a Task Either into a LoadResult Task, mapping Left to an HTTP error status and message.

#### `.orServerError ( ( Task ( Either e a ) ) -- ( Task ( LoadResult a ) ) ) ::`

Converts a Task Either into a LoadResult Task, mapping Left to 500 Internal Server Error.

#### `.requireFound ( ( Maybe a ) Str -- ( Task ( LoadResult a ) ) ) ::`

Converts a Maybe into a LoadResult Task, turning Nothing into a 404 error with the given message.

#### `.orNotFound ( ( Task ( Either e ( Maybe a ) ) ) Num Str Str -- ( Task ( LoadResult a ) ) ) ::`

Maps Left to an HTTP error (status, error message) and Right Nothing to a 404 error (not-found message).

#### `.orFound ( ( Task ( Either e ( Maybe a ) ) ) Str -- ( Task ( LoadResult a ) ) ) ::`

Maps Left to 500 Internal Server Error and Right Nothing to a 404 error with the given message.

#### `.thenLoad ( ( Task ( LoadResult a ) ) ( a -- ( Task ( LoadResult b ) ) ) -- ( Task ( LoadResult b ) ) ) ::`

Chains a fallible page-load step, short-circuiting on LoadRedirect or LoadError.

#### `.mapLoad ( ( Task ( LoadResult a ) ) ( a -- b ) -- ( Task ( LoadResult b ) ) ) ::`

Maps a pure transformation over the loaded value of a LoadResult Task.

#### `.withLoaded ( ( Task ( LoadResult a ) ) ( a -- ( Task ( LoadResult b ) ) ) ( a b -- c ) -- ( Task ( LoadResult c ) ) ) ::`

Runs a loaded step on the current pipeline value and folds its result into the next state.

#### `.withLoadEither ( ( Task ( LoadResult a ) ) ( a -- ( Task ( Either e b ) ) ) Num Str ( a b -- c ) -- ( Task ( LoadResult c ) ) ) ::`

Runs a fallible Task Either step, mapping Left to (status, message), and folds Right into the state.

#### `.withLoad ( ( Task ( LoadResult a ) ) ( a -- ( Task ( Either e b ) ) ) ( a b -- c ) -- ( Task ( LoadResult c ) ) ) ::`

Runs a fallible Task Either step, mapping Left to 500 Internal Server Error, and folds Right into the state.

#### `.actOk ( a -- ( Task ( Either ActionResult a ) ) ) ::`

Lifts a value into a continuing method-action pipeline Task (Right).

#### `.actReturn ( ActionResult -- ( Task ( Either ActionResult a ) ) ) ::`

Short-circuits a method-action pipeline with an ActionResult (Left).

#### `.actRedirect ( Str -- ( Task ( Either ActionResult a ) ) ) ::`

Short-circuits a method-action pipeline with a 303 redirect Response.

#### `.actError ( Num Str -- ( Task ( Either ActionResult a ) ) ) ::`

Short-circuits a method-action pipeline with an HTTP error Response.

#### `.actServerError ( -- ( Task ( Either ActionResult a ) ) ) ::`

Short-circuits a method-action pipeline with a 500 Internal Server Error Response.

#### `.actNotFound ( Str -- ( Task ( Either ActionResult a ) ) ) ::`

Short-circuits a method-action pipeline with a 404 Not Found Response.

#### `.actForbidden ( Str -- ( Task ( Either ActionResult a ) ) ) ::`

Short-circuits a method-action pipeline with a 403 Forbidden Response.

#### `.actOrError ( ( Task ( Either e a ) ) Num Str -- ( Task ( Either ActionResult a ) ) ) ::`

Converts a Task Either into an action pipeline, mapping Left to an HTTP error ActionResult.

#### `.actOrServerError ( ( Task ( Either e a ) ) -- ( Task ( Either ActionResult a ) ) ) ::`

Converts a Task Either into an action pipeline, mapping Left to 500 Internal Server Error.

#### `.actRequireFound ( ( Maybe a ) Str -- ( Task ( Either ActionResult a ) ) ) ::`

Converts a Maybe into an action pipeline, turning Nothing into a 404 error ActionResult.

#### `.actOrNotFound ( ( Task ( Either e ( Maybe a ) ) ) Num Str Str -- ( Task ( Either ActionResult a ) ) ) ::`

Maps Left to an HTTP error ActionResult and Right Nothing to a 404 ActionResult.

#### `.actOrFound ( ( Task ( Either e ( Maybe a ) ) ) Str -- ( Task ( Either ActionResult a ) ) ) ::`

Maps Left to 500 Internal Server Error and Right Nothing to a 404 ActionResult with the given message.

#### `.thenAct ( ( Task ( Either ActionResult a ) ) ( a -- ( Task ( Either ActionResult b ) ) ) -- ( Task ( Either ActionResult b ) ) ) ::`

Chains an action pipeline step, short-circuiting if an ActionResult was already returned.

#### `.mapAct ( ( Task ( Either ActionResult a ) ) ( a -- b ) -- ( Task ( Either ActionResult b ) ) ) ::`

Maps a pure transformation over the continuing value of an action pipeline.

#### `.withAct ( ( Task ( Either ActionResult a ) ) ( a -- ( Task ( Either ActionResult b ) ) ) ( a b -- c ) -- ( Task ( Either ActionResult c ) ) ) ::`

Runs an action step on the current pipeline value and folds its result into the next state.

#### `.withActEither ( ( Task ( Either ActionResult a ) ) ( a -- ( Task ( Either e b ) ) ) Num Str ( a b -- c ) -- ( Task ( Either ActionResult c ) ) ) ::`

Runs a fallible Task Either step inside an action pipeline, mapping Left to (status, message), and folds Right into the state.

#### `.withActOk ( ( Task ( Either ActionResult a ) ) ( a -- ( Task ( Either e b ) ) ) ( a b -- c ) -- ( Task ( Either ActionResult c ) ) ) ::`

Runs a fallible Task Either step inside an action pipeline, mapping Left to 500 Internal Server Error, and folds Right into the state.

#### `.finishAct ( ( Task ( Either ActionResult ActionResult ) ) -- ( Task ActionResult ) ) ::`

Unwraps a completed Either ActionResult ActionResult pipeline into a final Task ActionResult.

---

## @plylang/kit/Route/LoadResult

What a page or layout loader returns. LoadOk draws the page; LoadRedirect and LoadError short-circuit before the view.

### Types

#### `.LoadResult ( a. LoadOk .value a .status Num | LoadRedirect .status Num .location Str | LoadError .status Num .message Str ) ;`

Outcome of a page or layout loader: loaded value with status, redirect, or HTTP error.

### Instances

- `Functor LoadResult`

### Words

#### `.statusResult ( a Num -- ( LoadResult a ) ) ::`

Wraps a loaded value with an explicit HTTP status code as LoadOk.

#### `.okResult ( a -- ( LoadResult a ) ) ::`

Wraps a loaded value as a 200 OK LoadOk result.

#### `.redirectStatusResult ( Str Num -- ( LoadResult a ) ) ::`

Creates a LoadRedirect result with a location and status code (defaults to 303 if not a valid redirect code).

#### `.redirectResult ( Str -- ( LoadResult a ) ) ::`

Creates a 303 See Other LoadRedirect result for the given location.

#### `.errorResult ( Num Str -- ( LoadResult a ) ) ::`

Creates a LoadError result with an HTTP status code and error message.

---

## @plylang/kit/Route/Pattern

A route pattern. A static piece, one segment, or a tail that must stand last.

### Types

#### `.Segment ( Static Str | Affix .prefix Str .name Str .suffix Str | Param Str | Rest Str ) ;`

A single parsed route path segment: literal static text, prefixed/suffixed parameter, named parameter, or trailing rest capture.

#### `.Pattern ( ( Array Segment ) ) -`

Compiled route pattern represented as an ordered array of path Segments.

### Words

#### `.decodeSegment ( Str -- Str ) **`

Percent-decodes a single URL path or form segment.

#### `.encodeUri ( Str -- Str ) **`

A whole URI. A segment uses encodePart, which also encodes the slashes.

#### `.parsePattern ( Str -- Pattern ) ::`

The pattern, or the reason it is refused.

#### `.hasCaptures ( Str -- Bool ) ::`

Returns true if a route pattern string contains any parameter or rest captures.

#### `.matchPattern ( Pattern Str -- ( Maybe ( Map Str Str ) ) ) ::`

Matches a compiled Pattern against a URL pathname, returning captured parameters on success.

#### `.comparePatterns ( Pattern Pattern -- Ordering ) ::`

The earlier pattern is the more exact one.

```ply
"/blog/new" parsePattern "/blog/:slug" parsePattern comparePatterns show  ' => "LT"
```

#### `.href ( Str ( Map Str Str ) -- ( Maybe Str ) ) ::`

Instantiates a route pattern string with parameter values, URL-encoding captures; Nothing if any capture is missing or empty.

```ply
"/blog/:slug" emptyMap "slug" "hello" insert href "" fromMaybe  ' => "/blog/hello"
"/files/:path{.+}" emptyMap "path" "a/b" insert href "" fromMaybe  ' => "/files/a/b"
```

#### `.safeLocalPath ( Str -- ( Maybe Str ) ) ::`

Validates that a path is a safe local redirect target (starts with /, not //, and contains no backslashes).

```ply
"/blog" safeLocalPath "" fromMaybe  ' => "/blog"
"//evil.test" safeLocalPath "" fromMaybe  ' => ""
"/@:space" parsePattern "/@systems" matchPattern "space" atParam  ' => "systems"
"/v:ver.json" parsePattern "/v2.json" matchPattern "ver" atParam  ' => "2"
"/@:space/:page" emptyMap "space" "systems" insert "page" "rust" insert href "" fromMaybe  ' => "/@systems/rust"
```

---

## @plylang/kit/Static/Feed

A robots.txt file, a sitemap, and an RSS 2.0 feed, as ordinary routes.

### Types

#### `.FeedItem ( FeedItem .title Str .link Str .id ( Maybe Str ) .published ( Maybe Str ) .summary ( Maybe Str ) .author ( Maybe Str ) ) ;`

Single RSS 2.0 feed entry with title, link, and optional id, published date, summary, and author.

#### `.Feed ( Feed .origin Str .title Str .description ( Maybe Str ) .lang ( Maybe Str ) .pattern Str ) ;`

RSS 2.0 feed metadata: site origin, title, optional description and language, and route pattern.

### Words

#### `.robotsTxt ( -- Str ) ::`

Default permissive robots.txt body allowing all user agents on /.

#### `.robotsSitemap ( Str -- Str ) ::`

Builds a robots.txt body advertising the given sitemap URL.

#### `.sitemapXml ( Str ( Array Str ) -- Str ) ::`

Renders an XML sitemap document for an origin and list of relative paths.

#### `.robots ( -- ( Route s ) ) ::`

Static route serving default robots.txt at /robots.txt.

#### `.robotsWith ( Str -- ( Route s ) ) ::`

Serves `/robots.txt` advertising `<origin>/sitemap.xml`.

#### `.sitemap ( Str ( Array Str ) -- ( Route s ) ) ::`

Static route serving an XML sitemap at /sitemap.xml for an origin and list of paths.

#### `.feedItem ( Str Str -- FeedItem ) ::`

Title and link. The other fields stay empty.

#### `.feedItemId ( FeedItem Str -- FeedItem ) ::`

Sets the GUID string on a FeedItem.

#### `.feedItemPublished ( FeedItem Str -- FeedItem ) ::`

Sets the publication date (pubDate) string on a FeedItem.

#### `.feedItemSummary ( FeedItem Str -- FeedItem ) ::`

Sets the summary/description on a FeedItem.

#### `.feedItemAuthor ( FeedItem Str -- FeedItem ) ::`

Sets the author on a FeedItem.

#### `.feedOf ( Str Str -- Feed ) ::`

Origin and title. The path is /feed.xml. Description and lang stay empty.

#### `.feedDescription ( Feed Str -- Feed ) ::`

Sets the channel description on a Feed.

#### `.feedLanguage ( Feed Str -- Feed ) ::`

Sets the channel language code on a Feed.

#### `.feedAt ( Feed Str -- Feed ) ::`

Sets the route path where the Feed is served.

#### `.feedXml ( ( Array FeedItem ) Feed -- Str ) ::`

Renders an RSS 2.0 XML document string for the given items and Feed metadata.

```ply
< "Hello" "/hello" feedItem > "https://example.com" "Notes" feedOf feedXml "<title>Notes</title>" contains  ' => true
```

#### `.feedResponse ( ( Array FeedItem ) Feed -- Response ) ::`

Renders an RSS 2.0 HTTP Response with content-type application/rss+xml; charset=utf-8.

#### `.feed ( Feed ( ( Context s ) -- ( Task ( Array FeedItem ) ) ) -- ( Route s ) ) ::`

RSS 2.0 at the feed's path. Receives Context s so items can query Worker bindings or state.

---

## @plylang/kit/Static/Files

Static asset directory configuration and serving. Node reads the directory; Workers use the asset prefix.

### Types

#### `.StaticConfig ( StaticConfig .dir Str .base Str .cache ( Str -- Str ) .serves ( Str -- Bool ) ) ;`

Static file serving configuration: disk directory, URL prefix, cache-control function, and file filter.

### Words

#### `.staticBase ( -- Str ) ::`

Default URL prefix for static assets.

#### `.immutableCache ( Str -- Str ) ::`

Immutable long-lived cache header for content-hashed assets.

#### `.staticDir ( Str -- StaticConfig ) ::`

Static directory served at /static/ with no-cache and all filenames allowed.

#### `.withStaticPrefix ( StaticConfig Str -- StaticConfig ) ::`

Sets the URL prefix (ensuring a trailing slash) on a StaticConfig.

#### `.withCacheControl ( StaticConfig ( Str -- Str ) -- StaticConfig ) ::`

Sets the per-filename Cache-Control header builder on a StaticConfig.

#### `.withFileFilter ( StaticConfig ( Str -- Bool ) -- StaticConfig ) ::`

Sets the filename allow-predicate on a StaticConfig.

#### `.serveStatic ( StaticConfig -- ( Request -- ( Task ( Maybe Response ) ) ) ) ::`

Early handler that serves static files under the configured prefix. Nothing when outside the prefix.

---

## @plylang/kit/Static/Manifest

Prerendered static pages, keyed by path. The file is kit-data.json, beside the build.
Works uniformly for all typed routes (page, pageWith, pageFull).

### Types

#### `.PrerenderResult ( PrerenderResult .pages ( Map Str Str ) .routes ( Array Str ) .skipped ( Array Str ) ) ;`

Output of prerendering static pages: rendered path-to-HTML map, visited route IDs, and skipped paths.

#### `.StaticManifest ( StaticManifest .files Str .pages ( Maybe ( Map Str Str ) ) ) ;`

What a build hands the worker. files is the asset prefix.
pages is the prerendered static HTML map. Nothing means pages load live (as in wrangler dev).

### Words

#### `.prerenderManifestFile ( -- Str ) ::`

kit-data.json. The worker does not open it. A deploy copies the map into the manifest.

#### `.prerender ( ( App s ) -- ( Task PrerenderResult ) ) ::`

Renders every static page once via dispatch. 200 responses are recorded in pages; others stay live in skipped.

#### `.withPrerendered ( ( App s ) ( Map Str Str ) -- ( App s ) ) ::`

Serves prerendered static HTML documents before running state or loaders.
Requests for partial fragments (kit-part) or unknown addresses fall through to the live route.

#### `.emptyManifest ( -- StaticManifest ) ::`

No files and no prerendered pages.

#### `.withAssetPrefix ( StaticManifest Str -- StaticManifest ) ::`

The asset prefix the worker serves. The worker does not open the directory.

```ply
emptyManifest "/static" withAssetPrefix files>>  ' => "/static/"
```

#### `.withPrerenderedPages ( StaticManifest ( Map Str Str ) -- StaticManifest ) ::`

The prerendered HTML map. Known addresses answer directly from the manifest.

---

## @plylang/kit/Static/Pages

Static pages, written as the HTML documents prerender already rendered.
Skipped addresses stay live.

### Words

#### `.savePages ( ( App s ) Str -- ( Task ( Effect Unit ) ) ) ::`

Renders every static page once via prerender and writes all 200 HTML documents under dir.

---

## @plylang/kit/Static/Store

kit-data.json on disk. The worker does not import this module.
A missing file is an empty map, so every address stays live.

### Words

#### `.writeUtf8 ( Str Str -- Unit ) **`

Synchronously writes a UTF-8 string to a file path on disk (creating parent directories as needed).

#### `.savePrerenderMap ( Str PrerenderResult -- ( Effect Unit ) ) ::`

Writes the prerendered pages map to kit-data.json. Skipped addresses are not in it.

#### `.loadPrerenderMap ( Str -- ( Effect ( Map Str Str ) ) ) ::`

Loads the prerendered pages map from kit-data.json. A missing file yields an empty map.

