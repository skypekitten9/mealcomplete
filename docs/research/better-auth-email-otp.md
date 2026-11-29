# Can Better Auth do emailed sign-in codes on Workers + D1?

Research for #23, part of map #22. Researched 2026-11-29 against Better Auth `v1.7.29` (released 2026-11-28) and the current Cloudflare docs.

## Answer

**Yes.** Better Auth's `emailOTP` plugin gives passwordless sign-in with an emailed code. It runs on Cloudflare Workers with D1 through the Drizzle adapter, and the request handler mounts as a React Router resource route. Email codes skip password hashing, which is the one Better Auth workload known to blow the 10 ms free-tier CPU limit. The free tier should therefore be fine, but nobody has published a measurement, so the first slice should check it (see "Open risks"). The `magicLink` plugin is there as a fallback, configured the same way.

**Email provider:** start with **Resend** on its free tier (3,000 emails/month, 100/day), sending from the `eu-west-1` (Ireland) region. Its US-held account data is the trade-off. If that isn't acceptable, use **Scaleway Transactional Email** (French provider, 300/month free). Move to **Cloudflare Email Sending** once the project is on Workers Paid ($5/month, ADR-0001's planned upgrade). On the free plan it only sends to verified addresses in your own account, so it can't email real Users yet.

**Hosted fallback, if Better Auth falls through:** **WorkOS AuthKit**. It is free up to 1M MAU, its Magic Auth sends 6-digit emailed codes, and it has a React Router SDK and a `workerd` build.

## 1. Better Auth email OTP

What the `emailOTP` plugin does ([docs source](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/plugins/email-otp.mdx)):

- `POST /email-otp/send-verification-otp` with `type: "sign-in"` sends a code. `POST /sign-in/email-otp` with `{ email, otp }` signs in.
- **Sign-up and sign-in are the same flow.** "If the user is not registered, they'll be automatically registered." `disableSignUp: true` turns that off. This feeds the map's "Account lifecycle" question.
- Defaults: `otpLength: 6`, `expiresIn: 300` s, `allowedAttempts: 3` (then `TOO_MANY_ATTEMPTS`), `resendStrategy: "rotate"`.
- `storeOTP: "plain"` is the default. `"hashed"` and `"encrypted"` are also available. Hashing is recommended because codes live in the `verification` table.
- `changeEmail: { enabled: true, verifyCurrentEmail: true }` supports changing email with codes sent to both addresses. Also relevant to "Account lifecycle".
- The docs say: "It is recommended to not await the email sending to avoid timing attacks. On serverless platforms, use `waitUntil` or similar to ensure the email is sent."
- Password-reset and `forget-password` code types exist but don't matter here, because we have no passwords.

The magic-link fallback ([docs source](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/plugins/magic-link.mdx)) uses `sendMagicLink({ email, token, url })`. It also auto-registers (unless `disableSignUp`), defaults to `expiresIn: 300`, and offers `storeToken` hashing.

## 2. Running on Workers + D1 + Drizzle

**Runtime support is first-party and tested.** Better Auth's [Cloudflare guide](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/guides/cloudflare.mdx) covers what it needs:

- **Node.js compatibility.** It needs `node:crypto` and `AsyncLocalStorage`, so `nodejs_compat` must be on. Our `wrangler.jsonc` already sets it, with compat date `2026-11-20`.
- **Secrets.** `BETTER_AUTH_SECRET` is read from `process.env`. Workers populate that from secrets from compat date `2025-04-01`. Set it with `wrangler secret put` and keep the local value in `.dev.vars`.
- **Client IP.** Set `advanced.ipAddress.ipAddressHeaders: ["cf-connecting-ip"]`. Without it, rate limiting collapses to one shared bucket per path.
- **Background tasks.** Set `advanced.backgroundTasks.handler: waitUntil` from `cloudflare:workers`.
- **Database connections.** No connection pools at module scope. A D1 binding is not a pool, so this is fine for us.
- **Workers KV.** KV can't be `secondaryStorage` because it is eventually consistent and has a 60 s minimum TTL. Keep sessions and verification records in D1.

The repo runs a Cloudflare smoke suite against a real D1 binding in workerd: `e2e/smoke/test/fixtures/cloudflare/` covers auth flow, cold start, D1 concurrency, migrations, a verification lock and module scope ([fixture](https://github.com/better-auth/better-auth/tree/main/e2e/smoke/test/fixtures/cloudflare)). The suite exists because of a regression: [a postmortem](https://github.com/better-auth/better-auth/blob/main/.postmortem/cloudflare-create-require-runtime.md) records Workers startup crashes in 1.4.6 and 1.7.0-beta.4/5, both caused by `createRequire(import.meta.url)`. Since then, the smoke suite checks the published package's runtime helper. Lesson: pin the version and run the Worker build in CI before upgrading.

**Drizzle adapter** ([docs source](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/adapters/drizzle.mdx), [adapter source](https://github.com/better-auth/better-auth/blob/main/packages/drizzle-adapter/src/drizzle-adapter.ts)):

- Install `@better-auth/drizzle-adapter`, then `drizzleAdapter(db, { provider: "sqlite", schema })`.
- `transaction` defaults to `false`, and that is what D1 needs: D1 doesn't support interactive transactions.
- On SQLite, the single-use code consume (`consumeOne`) runs without a transaction. Only MySQL takes the `SELECT ... FOR UPDATE` path.
- The adapter normalises D1's `meta.changes` affected-row count. Better Auth runs a dedicated D1 test for this (`e2e/adapter/test/drizzle-v2-relations-adapter/adapter.drizzle.affected-count-d1.test.ts`).
- Schema: `npx auth@latest generate` writes Drizzle tables (`user`, `session`, `account`, `verification`, plus `rateLimit` if enabled). Then `drizzle-kit generate` creates the migration, which our existing `db:generate` script and `migrations/` dir already handle. The CLI stubs `cloudflare:workers` so it can load the config ([CLI docs](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/concepts/cli.mdx)).
- Programmatic `getMigrations` doesn't work with Drizzle ([database docs](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/concepts/database.mdx)). That doesn't matter for us, because we use drizzle-kit migrations.
- Better Auth can also take the raw `env.DB` binding through its built-in Kysely adapter, as the smoke fixture does. Drizzle is the better fit here because our schema and migrations are already Drizzle.

**React Router** ([integration docs](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/integrations/react-router.mdx)): add a resource route `app/routes/api.auth.$.ts` whose `loader` and `action` both return `auth.handler(request)`, and register `route("api/auth/*", ...)` in `app/routes.ts`. The client is `createAuthClient` from `better-auth/react` with `emailOTPClient()`. Inside loaders, read the session with `auth.api.getSession({ headers: request.headers })`.

**Fit with this repo:** `getDb(context)` builds Drizzle from the router context. The auth instance can be built the same way, once per request from `context`, or once at module scope with `import { env, waitUntil } from "cloudflare:workers"`. The auth code belongs in a deep Module under `apps/website/app/modules/`, per its README.

### Rate limiting

The rate limiter stores counters in memory by default, which is "not suitable ... in serverless environments" ([rate-limit docs](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/concepts/rate-limit.mdx)). Set `rateLimit.storage: "database"`, which adds a `rateLimit` table in D1. Add a custom rule on `/email-otp/send-verification-otp` so nobody can use the sign-in form to email-bomb an address or burn our email quota. Rate limiting is off in development unless `enabled: true`.

## 3. The 10 ms CPU budget

From [Workers limits](https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/workers/platform/limits.mdx):

- The free plan allows 10 ms CPU per HTTP request. "Waiting on network requests (such as `fetch()` calls, KV reads, or database queries) does **not** count toward CPU time."
- Each isolate has some built-in flexibility for occasional overruns.
- Global-scope startup has a separate 1 s limit.
- Cloudflare itself notes: "Heavier workloads that handle authentication, server-side rendering ... typically use 10-20 ms."

The known Better Auth CPU problem on Workers is **password hashing**. Pure-JS scrypt takes about 4.5–5 s of CPU ([better-auth#8860](https://github.com/better-auth/better-auth/issues/8860)). Email OTP never hashes a password. Per request, its CPU work is:

- generating a 6-digit code
- optionally hashing it with a fast digest (`storeOTP: "hashed"`)
- HMAC-signing the session cookie
- a few D1 round trips, which don't count toward CPU

All of that is microseconds to low milliseconds. Our biggest free-tier CPU risk is React Router SSR plus any rendering, not auth itself. Sending the email through `waitUntil` moves the provider `fetch` off the response path, and waiting on that `fetch` doesn't count as CPU anyway.

**Verdict:** likely to fit the free tier, but **unmeasured**. Neither Better Auth nor Cloudflare publishes a CPU figure for an OTP sign-in.

## 4. Email provider

|                                     | Free tier                                                                                      | First paid step                                             | EU data handling                                                                                                                                                                     | Workers fit                                                                                        |
| ----------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| **Cloudflare Email Sending** (Beta) | Free plan: **only to verified destination addresses in your account**. Useless for real Users. | Workers Paid ($5/mo): 3,000/mo included, then $0.35 / 1,000 | Not documented on the Email Service pages. Covered by Cloudflare's general DPA (not verified here).                                                                                  | Best: native `send_email` binding, no API key, `env.EMAIL.send({ to, from, subject, text, html })` |
| **Resend**                          | 3,000/mo, **100/day**, 3 domains, 30-day log retention                                         | Pro $20/mo for 50,000                                       | Can send from `eu-west-1` (Ireland), and free users can pick any region. "All account data, including email metadata, logs, and API records, is stored in the United States."        | Good: official Workers guide with the `resend` SDK, or plain `fetch`                               |
| **Postmark**                        | **100/mo**, no overage                                                                         | Basic $15/mo for 10,000                                     | US only: "primary data and servers are hosted at Deft's data center (located outside of Chicago)". "We currently don't have plans to add servers in the EU." Transfers rely on SCCs. | Fine: REST over `fetch`                                                                            |
| **Scaleway TEM**                    | 300/mo (Essential plan), then €0.25 / 1,000                                                    | Pay-as-you-go, no subscription                              | EU provider (France)                                                                                                                                                                 | REST over `fetch` (not tested on Workers)                                                          |
| **Brevo**                           | 300/day, API and SMTP included                                                                 | Paid plans                                                  | EU provider (France). The free plan reportedly adds a "Sent with Brevo" footer (help-centre page blocked automated fetches, so unverified for transactional mail).                   | REST over `fetch`                                                                                  |

Sources:

- Cloudflare: [Email Service overview](https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/email-service/index.mdx), [pricing](https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/email-service/platform/pricing.mdx), [limits](https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/email-service/platform/limits.mdx), [Workers API](https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/email-service/api/send-emails/workers-api.mdx)
- Resend: [pricing](https://resend.com/pricing), [regions](https://resend.com/docs/dashboard/domains/regions), ["Multi-region for everyone" changelog](https://resend.com/changelog/multi-region-for-everyone) (updated 2026-07-09), [Workers guide](https://resend.com/docs/send-with-cloudflare-workers)
- Postmark: [pricing](https://postmarkapp.com/pricing), [EU privacy](https://postmarkapp.com/euprivacy)
- Scaleway: [pricing](https://www.scaleway.com/en/pricing/managed-services/), [TEM plans](https://www.scaleway.com/en/docs/transactional-email/how-to/manage-tem-plans/)
- Brevo: [email API](https://www.brevo.com/features/email-api/), [free plan FAQ](https://help.brevo.com/hc/en-us/articles/208580669)

**Recommendation:**

1. **Now (Workers Free):** use Resend with the domain in `eu-west-1`. Its 100/day cap is the real limit, and it is plenty for an early app. What Resend sees is the address and the code, so the privacy cost is small. It still means sub-processor data held in the US, which belongs in the privacy notice. If the project wants EU-only processing, use Scaleway TEM: 300/month is tight but workable early on.
2. **Later (Workers Paid, $5/mo):** switch to Cloudflare Email Sending. You get 3,000/month included, no third party, no API key, and a binding that's easy to fake in tests. It is still Beta, though.
3. **Postmark:** not recommended. Its 100/month free tier is too small, and it has no EU option.

Keep the sender behind one small function, for example `sendSignInCode(email, code)`, so switching providers is a one-file change.

## 5. Hosted auth fallback

Only needed if Better Auth falls through.

- **WorkOS AuthKit** (recommended fallback):
  - Free for the first 1M MAU, then $2,500/mo per extra 1M ([pricing](https://workos.com/pricing)).
  - Magic Auth means "six-digit" one-time codes that "expire 10 minutes after issuance". WorkOS sends them by default, or you can send them yourself, and a custom UI via the API is supported ([Magic Auth docs](https://workos.com/docs/authkit/magic-auth)).
  - There is an official [`authkit-react-router`](https://github.com/workos/authkit-react-router) package, and `@workos-inc/node` ships a `workerd` export ([package.json](https://github.com/workos/workos-node/blob/main/package.json)).
  - Pricing doesn't mention EU data residency.
- **Clerk:** the Hobby plan has 50,000 monthly retained users per app and includes six-digit email codes. Pro costs $25/mo ($20 billed annually) ([pricing](https://clerk.com/pricing)). There is no EU data residency statement on the pricing page.

Either way, User data would live outside our EU D1 database, and that trade-off belongs in an ADR. With Better Auth, User data stays in the EU-jurisdiction D1 database (ADR-0001).

## Open risks to settle in the first auth slice

1. **Measure CPU.** Deploy a sign-in, then read CPU time per invocation in Workers Logs (observability is already enabled). Check `send-verification-otp`, `sign-in/email-otp`, and a loader that calls `getSession`. Also check `startup_time_ms` in the `wrangler deploy` output.
2. **Pin the Better Auth version.** Build the Worker in CI on every upgrade, given the recurring `createRequire` startup crash.
3. **Decide `disableSignUp`.** Better Auth's default merges sign-up and sign-in. That decision belongs to the map's "Account lifecycle" grilling.
4. **Sessions table growth on D1.** Better Auth writes sessions and verification rows to D1, and each sign-in costs a few D1 writes. That is negligible against the free tier, but expired rows need clearing.
