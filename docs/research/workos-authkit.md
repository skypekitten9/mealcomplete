# What does WorkOS AuthKit need from our React Router app on Workers?

Research for the ticket "What does WorkOS AuthKit need from our React Router app on Workers?", part of the map. Researched 2026-11-29 against `@workos-inc/authkit-react-router` `0.14.0` (published 2026-11-24, depends on `@workos-inc/node` `^8.13.0`), the WorkOS docs as published on that date, and this repo's `apps/website` (React Router `^8.5.3`, wrangler `^4.168.0`, `compatibility_date` `2026-11-20`, `compatibility_flags: ["nodejs_compat"]`).

Sign-in methods are WorkOS's job and out of scope. The one sign-in fact that matters here: sign-in emails need no domain of ours.

## Answer

**No domain of ours is needed in production.** The hosted sign-in page runs on a WorkOS-generated `*.authkit.app` subdomain, WorkOS sends its emails from its shared `workos-mail.com` domain, and redirect URIs only have to be `https://`. Custom domains are an optional $99/month add-on. Two catches:

1. **Production needs billing information on file**, even though AuthKit is free up to 1M monthly active users.
2. WorkOS "can't guarantee deliverability" from the shared email domain and recommends a custom email domain or provider for production. It works without one, but at WorkOS's discretion.

`https://<name>.<account>.workers.dev/callback` breaks no rule WorkOS publishes for exact redirect URIs. But `workers.dev` is on the Public Suffix List, and WorkOS rejects wildcards on public suffix domains. Per-version preview URLs (`*-mealcomplete.<account>.workers.dev`) can't be covered by one wildcard. Each URI has to be listed exactly. Nobody has yet checked that the production dashboard accepts a `workers.dev` URI, so do that first in the first auth slice.

**Workers fit is good on paper.** The SDK's dependencies all have edge builds: `@workos-inc/node`'s `workerd` export, `iron-session` 8, `jose` and React Router's own cookie storage. The session is a sealed cookie, so most requests make no server lookup. The README doesn't mention Cloudflare and calls non-Node runtimes "not extensively tested". CPU cost hasn't been measured.

**Keep Username and Admin in D1**, keyed by the WorkOS user id (`user_...`). WorkOS roles need an Organization membership, and metadata is capped at 10 small ASCII pairs that don't appear in the access token. **User data is in the US.** Every WorkOS infrastructure and email subprocessor is US-based, and there's no EU region. That's a change from ADR-0001's EU-jurisdiction D1.

## 1. Does production need a domain of ours?

| Thing               | Default in production                                                                                                                                                 | Needs our domain?                                                                                                                                                                                                                                                                | Source                                                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Hosted AuthKit page | "a randomly generated phrase plus the domain `authkit.app`, for instance `youthful-ginger-43.authkit.app`"                                                            | No. "in Production environments a custom domain can be configured" (optional)                                                                                                                                                                                                    | [Custom domains: AuthKit](https://workos.com/docs/custom-domains/authkit)                                                |
| Emails WorkOS sends | "By default WorkOS will send the following emails from the `workos-mail.com` domain in production environments." Magic Auth codes come from `access@workos-mail.com`. | No, but "WorkOS can't guarantee deliverability for email sent from the shared `workos-mail.com` domain. For production applications, use a custom email domain or a custom email provider". WorkOS "may suspend that team's ability to send email" on high bounce or spam rates. | [Email](https://workos.com/docs/email)                                                                                   |
| Redirect URIs       | Production "Requires `https://` for web apps". "the Redirect URI to your application cannot use HTTP or localhost".                                                   | No. Any HTTPS host is allowed.                                                                                                                                                                                                                                                   | [Environments](https://workos.com/docs/authkit/environments), [Redirect URIs](https://workos.com/docs/sso/redirect-uris) |
| Sign-out URI        | A default Sign-out URI must be set. "A URL with a wildcard cannot be set as the default Sign-out URI."                                                                | No                                                                                                                                                                                                                                                                               | [Sessions](https://workos.com/docs/authkit/sessions)                                                                     |

- The custom domains docs: "By default, a WorkOS domain will be used for services such as sending email and hosting AuthKit... in production you have the option to provide your own custom domain." Custom domains are "a paid service". They "can continue to incur monthly charges while configured, even when they aren't used" ([Custom domains](https://workos.com/docs/custom-domains)). The [pricing page](https://workos.com/pricing) lists "Custom domain" at **$99/mo**.
- The go-live checklist lists custom domains as step 6, "(Optional)". Step 2 is "**Unlock production** by adding billing information in the WorkOS Dashboard" ([Environments](https://workos.com/docs/authkit/environments)).
- **workers.dev and wildcards.** The Redirect URI rules say: "Wildcards cannot be used with public suffix domains". "A wildcard will not match across multiple subdomain levels". "A URL with a wildcard cannot be set as the default redirect URI" ([Redirect URIs](https://workos.com/docs/sso/redirect-uris)). `workers.dev` is listed in the [Public Suffix List](https://publicsuffix.org/list/public_suffix_list.dat), so `https://*.workers.dev/...` is out. Exact `workers.dev` URIs aren't restricted by any published rule. **Unverified:** that the production dashboard accepts one. A sandbox or staging environment won't prove it, because staging also allows `http://localhost`.
- Staging emails get a `[STAGING]` subject prefix. Production emails don't ([Email](https://workos.com/docs/email)).

**Paid add-ons we'd only need by choice:** a custom domain ($99/mo), Radar bot protection beyond 1,000 free checks ([pricing](https://workos.com/pricing)), or a custom email provider such as Resend (we pay that provider).

## 2. Fitting the React Router SDK on Workers

### Runtime

- `@workos-inc/node` 8.13.0 has a `workerd` export condition pointing at `lib/index.worker.mjs`, plus `edge-light` and `convex` conditions. Its only runtime dependency is `eventemitter3`. The worker build and its chunks import no `node:` modules (checked in the published tarball). Wrangler and the Cloudflare Vite plugin resolve the `workerd` condition.
- `@workos-inc/authkit-react-router` 0.14.0 depends on `iron-session ^8` (WebCrypto), `jose ^5`, `valibot` and `@workos-inc/node ^8.13.0`, and peers on `react-router ^7.2.0 || ^8.0.0`. The README says: "This library supports React Router `^7.2.0` and `^8.0.0`".
- **No Cloudflare-specific guidance.** The README never mentions Cloudflare or Workers. It warns that use in non-Node runtimes such as "Deno or Edge functions" "has not been extensively tested". The repo has no open or closed issues mentioning Cloudflare or Workers (GitHub search, 2026-11-29).
- **History of breakage in `@workos-inc/node`** on Workers and edge runtimes: [#964](https://github.com/workos/workos-node/issues/964), [#1081 `process is not defined`](https://github.com/workos/workos-node/issues/1081), [#1090 broken since 7.15](https://github.com/workos/workos-node/issues/1090), [#1306 dynamic require of `buffer` under `nodejs_compat`](https://github.com/workos/workos-node/issues/1306), [#1538 8.11.0 pulled `node:events` into the worker entry](https://github.com/workos/workos-node/issues/1538). All are closed. Lesson, as with Better Auth: pin versions and build the Worker in CI before upgrading.
- [#1350 "Cloudflare Worker cannot verify webhooks with SDK"](https://github.com/workos/workos-node/issues/1350) (signature mismatch, 7.69.1) is closed, but the thread doesn't clearly show a fix. This is another reason to prefer the Events API (see section 3).

### Compat flags and secrets

- **Flags:** our existing `nodejs_compat` with compat date `2026-11-20` is enough. The worker build needs no Node modules. `nodejs_compat` matters because the SDK reads config from `process.env` by default (`config.ts`: `typeof process !== 'undefined' && process.env ? process.env[key] : undefined`). Workers populate `process.env` from vars and secrets under `nodejs_compat` from compat date 2025-04-01, as the Better Auth research found. Alternatively, call `configure((key) => env[key])` with `env` from `cloudflare:workers`. Config is a module-level singleton, and so is the `WorkOS` client (`getWorkOS = lazy(...)`), so it's built once per isolate.
- **Secrets** (README table):
  - `WORKOS_CLIENT_ID` is required. It's not secret and can be a var.
  - `WORKOS_REDIRECT_URI` is required. It's our `https://.../callback` and also decides the cookie's `secure` flag.
  - `WORKOS_COOKIE_PASSWORD` is required, "min 32 chars". It's a real secret, set with `wrangler secret put` and kept in `.dev.vars` locally.
  - `WORKOS_API_KEY` is optional. Without it the SDK runs as a "keyless PKCE public client", where sign-in, callback, refresh and sign-out work but management APIs don't. **We need it** to delete Users and read events.
  - Optional settings: `WORKOS_COOKIE_MAX_AGE` (default `34560000` s = 400 days), `WORKOS_COOKIE_NAME` (default `wos-session`).

### Getting the signed-in User in loaders and actions

- **Callback route.** `export const loader = authLoader()` on the route matching `WORKOS_REDIRECT_URI`. It takes an `onSuccess` hook and a `returnPathname` option. `onSuccess` is the natural place to upsert the D1 User row on first sign-in.
- **Loaders.** `authkitLoader(args, loader?, { ensureSignedIn? })` returns `{ user, sessionId, organizationId, role, permissions, ... }` merged with our loader's data. It refreshes expired access tokens and sets the new cookie. `ensureSignedIn: true` redirects to AuthKit. The `user` is the WorkOS User object stored in the cookie at sign-in or last refresh.
- **Actions and lower-level use.** The SDK exports no `authkitAction`. `withAuth(args)` unseals the cookie and decodes the access token claims. It "Does not handle automatic token refresh" and returns `user: null` if the access token is expired, logging that `authkitLoader` should run in a parent or root route (`src/auth.ts`). So an action relies on a loader having refreshed recently. A form posted after the access token expired gets `user: null`, and our code then has to redirect or re-run the loader. The token lifetime is set in the dashboard. **Needs measuring:** whether this bites in practice.
- **Sign-out.** `signOut(request, { returnTo? })` in an action. It destroys the session cookie and cleans up stray PKCE verifier cookies. If there's a session id, it redirects to WorkOS's logout URL (`api.workos.com/user_management/sessions/logout?session_id=...`), which ends the WorkOS session and redirects to the default Sign-out URI or `returnTo` (`terminateSession` in `src/session.ts`; [Sessions](https://workos.com/docs/authkit/sessions)).
- Exports in 0.14.0: `authLoader, authkitLoader, configure, withAuth, getConfig, getFeatureFlagsRuntimeClient, getSignInUrl, getSignUpUrl, getWorkOS, refreshSession, saveSession, signOut, switchToOrganization`.

### Where the session lives

- **A sealed cookie, with no server lookup on the common path.** React Router `createCookieSessionStorage` holds a cookie named `wos-session`, set `httpOnly`, `sameSite: "lax"`, `secure` when the redirect URI is HTTPS, signed with `cookiePassword`. Its `jwt` field is an `iron-session` `sealData` of `{ accessToken, refreshToken, user, impersonator }` (`src/sessionStorage.ts`, `src/session.ts`). You can swap in a custom React Router `SessionStorage` (for example D1-backed) via the `storage`/`cookie` options. It must then be passed to the callback route too (README "Customizing Session Storage").
- **Per request,** `authkitLoader` unseals the cookie and verifies the access token JWT with `jose` against WorkOS's remote JWKS. `createRemoteJWKSet` is cached at module scope, so it fetches once per isolate, with a cooldown. If the token is invalid or expired, it calls `authenticateWithRefreshToken` (a network round-trip to `api.workos.com`) and re-seals the cookie.
- **Session length** is set in the dashboard: "Session length, access token duration, and inactivity timeout can all be configured within the Sessions tab" ([Sessions](https://workos.com/docs/authkit/sessions)). The docs don't give defaults or allowed ranges. The cookie's own lifetime is `cookieMaxAge` (default 400 days, and the README's example shows `60 * 60 * 24 * 30` for 30 days). The shorter of the two wins.

### CPU cost (10 ms free-tier limit)

**Not measured. Nobody has published numbers.** What a signed-in request does, from the source:

- An HMAC check on the React Router cookie signature (WebCrypto).
- An iron unseal (WebCrypto AES-CBC and HMAC).
- An RS256 JWT verify (WebCrypto).
- JSON parsing.

This is all native WebCrypto, with no password hashing or KDF loop, so it should sit well under 10 ms. The JWKS fetch (cold isolates) and the refresh call (whenever the access token expires) are network waits, which don't count as CPU time but add latency. **The first auth slice should check CPU time in Workers Logs**, especially the callback and refresh paths and cold starts, where module init for `@workos-inc/node` counts.

## 3. User data

- **What WorkOS stores:** `id`, `email`, `email_verified`, `first_name`, `last_name`, `name`, `profile_picture_url`, `external_id`, `metadata`, `last_sign_in_at`, `locale`, `created_at`, `updated_at` ([User object](https://workos.com/docs/reference/authkit/user)). Ids look like `user_01E4ZCR3C56J083X43JQXF3JK5`. The access token's `sub` carries this id ([Access token](https://workos.com/docs/reference/authkit/session-tokens/access-token)).
- **Key D1 on the WorkOS user id.** `external_id` (unique, ≤64 chars) can also hold our id if we ever want WorkOS-side lookups by it ([Metadata](https://workos.com/docs/authkit/metadata)).
- **Metadata won't do for Username and Admin.** The limits: "You can add up to 10 key-value pairs", keys "Up to 40 characters long. ASCII only", values "Up to 600 characters long. ASCII only". Usernames may not be ASCII. Metadata is "not in the response body of the User Authentication operations", so it isn't in the session without a JWT template. And WorkOS can't enforce Username uniqueness, which we need (see GLOSSARY: Username is unique).
- **Roles won't do for Admin either.** "Roles ... are assigned to users through organization memberships". The environment's default `member` role applies to every organization member ([Roles and permissions](https://workos.com/docs/authkit/roles-and-permissions)). Using roles means creating an Organization and adding every User to it, which is a lot of machinery for one boolean. **Recommendation: a D1 `users` table keyed by WorkOS user id, holding Username and Admin**, created in `authLoader`'s `onSuccess` or on the first signed-in request.
- **Deleting a User:** `DELETE /user_management/users/{id}`: "Permanently deletes a user in the current environment. It cannot be undone." ([User reference](https://workos.com/docs/reference/authkit/user)). The SDK has `getWorkOS().userManagement.deleteUser(id)`, which needs an API key. Our own delete flow would delete the D1 rows and call this.
- **Keeping D1 in sync:** there are `user.created`, `user.updated`, `user.deleted`, `session.created` and `session.revoked` events ([Events](https://workos.com/docs/events)). They come two ways:
  - The **Events API** (pull). WorkOS recommends it "instead of webhooks to keep your data in sync". It guarantees order and needs no public endpoint. It "returns events up to 90 days old" ([Data syncing](https://workos.com/docs/events/data-syncing)). On Workers that means a Cron Trigger.
  - **Webhooks.** These need a public HTTPS endpoint verifying `workos-signature`. Order isn't guaranteed.
  - If deletion only ever starts in our app, we may need neither: we delete D1 and WorkOS together. Sync matters if Users can be deleted or emails changed from the WorkOS dashboard.

## 4. Data location and cost

- **Location: US.** WorkOS's [subprocessor list](https://trust.workos.com/subprocessors) gives AWS (cloud infrastructure), Cloudflare (edge) and Vercel (app hosting), all "United States". Email goes through Postmark and SendGrid, also US. WorkOS's [DPA](https://workos.com/legal/dpa) authorises transfer "from the European Economic Area, Switzerland, and/or the United Kingdom to the United States". We found no EU region or data residency option in WorkOS's own docs. A WorkOS blog post describes authentication flowing "through WorkOS's US-based service" ([blog](https://workos.com/blog/data-residency-for-enterprise-saas)). This conflicts with the EU-only intent of ADR-0001's D1, so the decision should record it.
- **Free tier:** AuthKit is free for the "First 1M MAUs". Each additional 1M MAUs costs $2,500/mo. An MAU is "A user who performs any action (sign up, sign in, or profile update) within a calendar month" ([pricing](https://workos.com/pricing)). The environments guide: "If you're building an app that only uses AuthKit ... with no Single Sign-On connections, you won't incur any charges in production as long as you stay under 1 million monthly active users. However, you still need to add billing information to unlock the production environment." Staging is free.
- **When billing starts:** above 1M MAU, or as soon as we turn on a paid add-on (custom domain $99/mo, enterprise SSO or Directory Sync connections, Radar beyond its free checks).

## 5. Testing signed-in flows

- **No official fake.** The package's `src/test-utils/test-helpers.ts` is internal Jest tooling and isn't exported. The README offers nothing for app tests beyond `debug: true` and memory session storage.
- **A forged cookie works only for `withAuth`, not `authkitLoader`.** We can make a valid cookie ourselves: `sealData({ accessToken, refreshToken, user }, { password })` inside a React Router cookie signed with the same `cookiePassword`. `withAuth` only decodes the token's claims and checks `exp`, so an unsigned test JWT with a future `exp` gets through. `authkitLoader` verifies the JWT against WorkOS's remote JWKS. A forged token fails, so it calls the refresh endpoint, and that fails too, so the test hits WorkOS (`updateSession` in `src/session.ts`).
- **Recommended seam:** wrap the SDK inside our auth Module behind a small interface, such as `getSignedInUser(request) → { workosUserId } | null`, `requireUser`, `signOut`. Then inject a fake in Vitest (`@cloudflare/vitest-plugin`) and in local or CI end-to-end runs, for example with an env-flagged fake implementation. This matches the deep-Module rules in `apps/website/app/modules/README.md`.
- **Real end-to-end checks** belong in the WorkOS **staging** environment: it's free, allows `http://localhost` redirect URIs, and has the same rate limits as production. Test users should use reserved domains: "use email addresses on reserved example domains such as `user@example.com`. WorkOS accepts these addresses but never sends email to them" ([Environments](https://workos.com/docs/authkit/environments), [Email](https://workos.com/docs/email)). Because codes to `example.com` are dropped, a fully automated sign-in through the hosted page needs a test user created via the API, or a real inbox. That's a manual or occasional check, not something to run on every CI run.

## Open risks and things to measure

1. **Confirm a production environment accepts `https://mealcomplete.<account>.workers.dev/callback`** as a redirect URI and as the default Sign-out URI. Adding billing info is needed first.
2. **CPU time** for signed-in requests, the callback, refresh and cold start, measured in Workers Logs.
3. **Deliverability** of `workos-mail.com` codes to common inboxes (Gmail, Outlook), since WorkOS doesn't guarantee it.
4. **Actions after access-token expiry** (`withAuth` returns `user: null`), and the dashboard session defaults (not documented).
5. **US data location.** Record it explicitly in the auth decision or ADR.
6. **Workers support isn't first-class.** No Cloudflare docs or tests exist for the React Router SDK, and `@workos-inc/node` has broken on Workers several times. Pin versions.
