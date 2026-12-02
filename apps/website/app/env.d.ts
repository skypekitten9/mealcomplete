// Bindings `wrangler types` can't see: vite.config.ts sets AUTH for `vp dev` and the tests only,
// and the secrets aren't in wrangler.jsonc. The WorkOS vars are repeated here as optional because a
// deployment without WorkOS (the tests, `vp dev` without .dev.vars) has none of them.
interface AuthBindings {
  /** "fake" picks the fake sign-in. */
  AUTH?: string;
  WORKOS_API_KEY?: string;
  WORKOS_COOKIE_PASSWORD?: string;
  WORKOS_CLIENT_ID?: string;
  WORKOS_REDIRECT_URI?: string;
}

interface Env extends AuthBindings {}

declare namespace Cloudflare {
  interface Env extends AuthBindings {}
}
