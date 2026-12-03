interface AuthBindings {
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
