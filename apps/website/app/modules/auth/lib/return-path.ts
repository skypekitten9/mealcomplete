const base = "https://return-path.invalid";

/** Keeps a return path only if it stays on this site, so sign-in can't be an open redirect. */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  try {
    const url = new URL(value, base);
    if (url.origin !== base) return "/";
    const path = `${url.pathname}${url.search}${url.hash}`;
    // Dot segments collapse after the origin check, so "/.//evil.example" comes out as
    // "//evil.example": a protocol-relative URL that browsers follow off-site.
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
