import { SIDEBAR_COOKIE_NAME } from "@workspace/ui/components/sidebar";

const sidebarCookie = new RegExp(`(?:^|;\\s*)${SIDEBAR_COOKIE_NAME}=([^;]*)`);

export function sidebarOpen(request: Request) {
  const cookie = request.headers.get("Cookie") ?? "";
  return sidebarCookie.exec(cookie)?.[1] !== "false";
}
