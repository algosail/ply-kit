import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { page, onPost, Respond } from "../dist/Route.js"
import { application, withMiddleware } from "../dist/Route/App.js"
import { text } from "../dist/Http/Response.js"
import { Secret, cookie, signedCookie, verifySignedCookie } from "../dist/Http/Cookie.js"
import { requestOf, binding, hasBinding } from "../dist/Http/Request.js"
import { dummyHash, hashPassword, verifyPassword } from "../dist/Auth/Password.js"
import { wait } from "../foreign/Host/Node.js"
import { csp, defaultCsp, allowStyle, reportOnly, setDirective } from "../dist/Middleware/Csp.js"
import {
  csrfMiddleware,
  csrfWith,
  defaultCsrf,
  allowInsecureCookie,
  skipOriginCheck,
  withTrustedOrigin,
} from "../dist/Middleware/Csrf.js"
import { strMap, line, withRunning, tokenFrom, taskOf } from "./helpers.mjs"

const OWN = "base-uri 'self'; default-src 'self'; frame-ancestors 'none'; object-src 'none'"

async function withGuard(mw, run) {
  const home = onPost(
    page("/", () => line("ok")),
    () => taskOf(Respond(text("wrote"))),
  )
  const guarded = withMiddleware(application([home]), [mw])
  await withRunning(guarded, run)
}

describe("cookies, CSRF, and CSP", () => {
  it("signs and verifies signed cookies and rejects tampered values", () => {
    const secret = Secret("secret")
    const sealedValue = signedCookie(cookie("sid", "abc"), secret).value
    assert.ok(sealedValue.startsWith("abc."))

    const asked = requestOf("GET", "/", strMap({ cookie: `sid=${sealedValue}` }), "")
    const opened = verifySignedCookie(asked, "sid", secret)
    assert.equal(opened.$$tag, "Just")
    assert.equal(opened.value, "abc")

    const flipped = sealedValue.slice(0, -1) + (sealedValue.at(-1) === "A" ? "B" : "A")
    const tampered = requestOf("GET", "/", strMap({ cookie: `sid=${flipped}` }), "")
    const rejected = verifySignedCookie(tampered, "sid", secret)
    assert.equal(rejected.$$tag, "Nothing")
  })

  it("enforces CSRF tokens via header and form, rejects missing cookie or foreign origin", async () => {
    await withGuard(csrfMiddleware(), async (base) => {
      const noCookie = await fetch(`${base}/`, { method: "POST" })
      assert.equal(noCookie.status, 403)
      const freshCookie = noCookie.headers.get("set-cookie") ?? ""
      assert.match(freshCookie, /kit-csrf=/)
      assert.notEqual(tokenFrom(noCookie), "")

      const first = await fetch(`${base}/`)
      assert.equal(first.status, 200)
      const cookieLine = first.headers.get("set-cookie") ?? ""
      assert.match(cookieLine, /kit-csrf=/)
      assert.match(cookieLine, /Secure/)
      assert.equal(cookieLine.includes("HttpOnly"), false)
      const token = tokenFrom(first)
      assert.notEqual(token, "")

      const wrote = await fetch(`${base}/`, {
        method: "POST",
        headers: { cookie: `kit-csrf=${token}`, "kit-csrf": token },
      })
      assert.equal(wrote.status, 200)
      assert.equal(await wrote.text(), "wrote")

      const formed = await fetch(`${base}/`, {
        method: "POST",
        headers: {
          cookie: `kit-csrf=${token}`,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: `_csrf=${token}`,
      })
      assert.equal(formed.status, 200)

      const bare = await fetch(`${base}/`, {
        method: "POST",
        headers: { cookie: `kit-csrf=${token}` },
      })
      assert.equal(bare.status, 403)

      const foreign = await fetch(`${base}/`, {
        method: "POST",
        headers: {
          cookie: `kit-csrf=${token}`,
          "kit-csrf": token,
          origin: "http://evil.test",
        },
      })
      assert.equal(foreign.status, 403)

      const ours = await fetch(`${base}/`, {
        method: "POST",
        headers: {
          cookie: `kit-csrf=${token}`,
          "kit-csrf": token,
          origin: new URL(base).origin,
        },
      })
      assert.equal(ours.status, 200)
    })
  })

  it("supports allowInsecureCookie, skipOriginCheck, and withTrustedOrigin options via csrfWith", async () => {
    await withGuard(csrfWith(allowInsecureCookie(defaultCsrf())), async (base) => {
      const first = await fetch(`${base}/`)
      const cookieLine = first.headers.get("set-cookie") ?? ""
      assert.match(cookieLine, /kit-csrf=/)
      assert.equal(cookieLine.includes("Secure"), false)
    })

    await withGuard(csrfWith(skipOriginCheck(defaultCsrf())), async (base) => {
      const first = await fetch(`${base}/`)
      const token = tokenFrom(first)
      const foreign = await fetch(`${base}/`, {
        method: "POST",
        headers: {
          cookie: `kit-csrf=${token}`,
          "kit-csrf": token,
          origin: "http://evil.test",
        },
      })
      assert.equal(foreign.status, 200)
    })

    await withGuard(csrfWith(withTrustedOrigin(defaultCsrf(), "http://evil.test")), async (base) => {
      const first = await fetch(`${base}/`)
      const token = tokenFrom(first)
      const allowed = await fetch(`${base}/`, {
        method: "POST",
        headers: {
          cookie: `kit-csrf=${token}`,
          "kit-csrf": token,
          origin: "http://evil.test",
        },
      })
      assert.equal(allowed.status, 200)

      const local = await fetch(`${base}/`, {
        method: "POST",
        headers: {
          cookie: `kit-csrf=${token}`,
          "kit-csrf": token,
          origin: new URL(base).origin,
        },
      })
      assert.equal(local.status, 403)
    })
  })

  it("sets default CSP, allowStyle, and report-only policies", async () => {
    const cspApp = withMiddleware(application([page("/", () => line("ok"))]), [csp(defaultCsp())])
    await withRunning(cspApp, async (base) => {
      const res = await fetch(`${base}/`)
      assert.equal(res.status, 200)
      assert.equal(res.headers.get("content-security-policy"), OWN)
      assert.equal(res.headers.get("content-security-policy-report-only"), null)
    })

    const styledApp = withMiddleware(application([page("/", () => line("ok"))]), [
      csp(allowStyle(defaultCsp(), "'unsafe-inline'")),
    ])
    await withRunning(styledApp, async (base) => {
      const res = await fetch(`${base}/`)
      assert.equal(res.status, 200)
      assert.equal(res.headers.get("content-security-policy"), `${OWN}; style-src 'unsafe-inline'`)
    })

    const reported = withMiddleware(application([page("/", () => line("ok"))]), [
      csp(reportOnly(setDirective(defaultCsp(), "img-src", "'self' data:"))),
    ])
    await withRunning(reported, async (base) => {
      const res = await fetch(`${base}/`)
      assert.equal(res.headers.get("content-security-policy"), null)
      assert.equal(
        res.headers.get("content-security-policy-report-only"),
        "base-uri 'self'; default-src 'self'; frame-ancestors 'none'; img-src 'self' data:; object-src 'none'",
      )
    })
  })

  it("hashes dev __kitMap importmap script into CSP script-src and escapes angle brackets", async () => {
    const previousMap = globalThis.__kitMap
    globalThis.__kitMap = JSON.stringify({ imports: { "@x": "/_kit/<pkg>.js" } })
    try {
      const mapped = withMiddleware(application([page("/", () => line("ok"))]), [csp(defaultCsp())])
      await withRunning(mapped, async (base) => {
        const res = await fetch(`${base}/`)
        const html = await res.text()
        const found = html.match(/<script type="importmap">([\s\S]*?)<\/script>/)
        assert.ok(found)
        const body = found[1]
        assert.equal(body.includes("<"), false)
        assert.equal(body.includes("\\u003c"), true)
        const hash = createHash("sha256").update(body).digest("base64")
        assert.equal(
          res.headers.get("content-security-policy"),
          `${OWN}; script-src 'self' 'sha256-${hash}'`,
        )
      })
    } finally {
      if (previousMap === undefined) delete globalThis.__kitMap
      else globalThis.__kitMap = previousMap
    }
  })

  it("hashes and verifies PBKDF2 passwords and reads platform bindings", async () => {
    const hashed = await wait(hashPassword("correct-horse-battery"))
    assert.equal(hashed.$$tag, "Right")
    assert.equal(hashed.value.rounds, 40000)
    assert.ok(hashed.value.salt.length > 0)
    assert.ok(hashed.value.hash.length > 0)

    const good = await wait(verifyPassword("correct-horse-battery", hashed.value))
    assert.equal(good.$$tag, "Right")
    assert.equal(good.value, true)

    const bad = await wait(verifyPassword("wrong-password", hashed.value))
    assert.equal(bad.$$tag, "Right")
    assert.equal(bad.value, false)

    const dummy = await wait(verifyPassword("anything", dummyHash()))
    assert.equal(dummy.$$tag, "Right")
    assert.equal(dummy.value, false)

    const env = { SESSION_SECRET: "top-secret", DB: {} }
    assert.deepEqual(binding(env, "SESSION_SECRET"), { $$tag: "Just", value: "top-secret" })
    assert.deepEqual(binding(env, "MISSING"), { $$tag: "Nothing" })
    assert.equal(hasBinding(env, "DB"), true)
    assert.equal(hasBinding(env, "MISSING"), false)
  })
})
