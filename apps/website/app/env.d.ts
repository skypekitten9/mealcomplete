interface AuthBindings {
  AUTH?: string;
  WORKOS_API_KEY?: string;
  WORKOS_COOKIE_PASSWORD?: string;
}

interface Env extends AuthBindings {}

declare namespace Cloudflare {
  interface Env extends AuthBindings {}
}
