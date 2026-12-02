import { createExecutionContext } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import worker from "../workers/app";

export const origin = "https://mealcomplete.test";

export function request(path: string, init?: RequestInit) {
  // Redirects come back as responses, so tests can check their targets and cookies.
  return exports.default.fetch(`${origin}${path}`, { redirect: "manual", ...init });
}

/** Sends a request through the Worker's fetch handler with other bindings, as a deploy would. */
export function requestWith(bindings: Partial<Env>, path: string, init?: RequestInit) {
  const request = new Request(`${origin}${path}`, { redirect: "manual", ...init });
  return worker.fetch(
    request as Parameters<typeof worker.fetch>[0],
    { ...env, ...bindings },
    createExecutionContext(),
  );
}

/** Form fields; pass URLSearchParams to repeat a field, as the rows of a list do. */
export type FormFields = Record<string, string> | URLSearchParams;

export function postForm(path: string, fields: FormFields, init?: RequestInit) {
  return request(path, { ...init, method: "POST", body: new URLSearchParams(fields) });
}

/** A browser's cookie jar: each request sends the cookies earlier responses set. */
export class Browser {
  private cookies = new Map<string, string>();

  constructor(private send: typeof request = request) {}

  async request(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (this.cookies.size > 0) headers.set("Cookie", this.cookieHeader());
    const response = await this.send(path, { ...init, headers });
    for (const setCookie of response.headers.getSetCookie()) this.store(setCookie);
    return response;
  }

  postForm(path: string, fields: FormFields) {
    return this.request(path, { method: "POST", body: new URLSearchParams(fields) });
  }

  private cookieHeader() {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  }

  private store(setCookie: string) {
    const [pair = "", ...attributes] = setCookie.split(";").map((part) => part.trim());
    const [name = "", value = ""] = pair.split(/=(.*)/s);
    const expired = attributes.some(
      (attribute) =>
        /^max-age=0$/i.test(attribute) ||
        (/^expires=/i.test(attribute) && Date.parse(attribute.slice(8)) <= Date.now()),
    );
    if (expired || value === "") this.cookies.delete(name);
    else this.cookies.set(name, value);
  }
}

/** The redirect's target, as a path when it stays on this site. */
export function expectRedirect(response: Response) {
  if (response.status < 300 || response.status >= 400) {
    throw new Error(`Expected a redirect, got ${response.status}`);
  }
  const location = response.headers.get("Location") ?? "";
  const url = new URL(location, origin);
  return url.origin === origin ? `${url.pathname}${url.search}` : location;
}
