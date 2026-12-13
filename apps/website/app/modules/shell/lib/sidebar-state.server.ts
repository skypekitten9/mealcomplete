export function sidebarOpen(request: Request) {
  const cookie = request.headers.get("Cookie") ?? "";
  return /(?:^|;\s*)sidebar_state=([^;]*)/.exec(cookie)?.[1] !== "false";
}
