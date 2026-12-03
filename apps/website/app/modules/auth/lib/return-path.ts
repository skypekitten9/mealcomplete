const base = "https://return-path.invalid";

export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  try {
    const url = new URL(value, base);
    if (url.origin !== base) return "/";
    const path = `${url.pathname}${url.search}${url.hash}`;
    return /^\/[/\\]/.test(path) ? "/" : path;
  } catch {
    return "/";
  }
}

export function returnPathFrom(request: Request) {
  return safeReturnPath(new URL(request.url).searchParams.get("returnTo"));
}

export function withReturnPath(path: string, returnTo: string) {
  return `${path}?${new URLSearchParams({ returnTo })}`;
}
