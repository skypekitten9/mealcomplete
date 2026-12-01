// Bindings `wrangler types` can't see: vite.config.ts sets AUTH for `vp dev` and the tests only,
// and WORKOS_API_KEY is a secret.
interface AuthBindings {
  /** "fake" picks the fake sign-in. */
  AUTH?: string;
  WORKOS_API_KEY?: string;
}

interface Env extends AuthBindings {}

declare namespace Cloudflare {
  interface Env extends AuthBindings {}
}
