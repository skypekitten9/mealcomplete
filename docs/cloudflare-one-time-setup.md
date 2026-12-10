# Cloudflare one-time setup

Manual steps to rebuild the production environment from scratch. The environment already exists, so you only need these when recreating it.

1. Create a Cloudflare account (the free Workers plan is enough).
2. Create a Cloudflare API token, limited to this account, with only the "Workers Scripts: Edit" and "D1: Edit" permissions.
3. Create the production database in the EU jurisdiction, which can't be changed later: `vp exec --filter website wrangler d1 create mealcomplete-prod --jurisdiction eu`. Then put its name and ID in the `d1_databases` binding in `apps/website/wrangler.jsonc`.
4. Add the GitHub Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to the repo.
5. Protect `main`: require a pull request, block force-pushes, don't exempt admins, and require the "Check and test" status check.
6. Set up sign-in in WorkOS (ADR 0002): add billing info so the Production environment unlocks, then under Applications → the Production application, register the redirect URI `https://<worker>.workers.dev/callback`, the sign-out URI `https://<worker>.workers.dev/` (as the default) and the initiate login URL `https://<worker>.workers.dev/sign-in`. Put the application's Client ID and the redirect URI in the `vars` of `apps/website/wrangler.jsonc`.
7. Set the Worker secrets: `vp exec --filter website wrangler secret put WORKOS_API_KEY` (a Production API key) and `vp exec --filter website wrangler secret put WORKOS_COOKIE_PASSWORD` (at least 32 characters, such as the output of `openssl rand -base64 32`). Sign-in stays hidden until `WORKOS_API_KEY` is set.

## Signing in through WorkOS on `vp dev`

`vp run dev` uses the fake sign-in, with the seeded Users. `vp run dev:staging` signs in through WorkOS Staging instead: it reads `WORKOS_CLIENT_ID`, `WORKOS_API_KEY`, `WORKOS_REDIRECT_URI=http://localhost:5173/callback` and `WORKOS_COOKIE_PASSWORD` from the Staging environment in `apps/website/.dev.vars`. Those keys can stay in the file: `vp run dev` ignores them.
