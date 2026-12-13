import { Shell } from "../modules/shell";
import { sidebarOpen } from "../modules/shell/index.server";
import type { Route } from "./+types/shell";

export function loader({ request }: Route.LoaderArgs) {
  return { sidebarOpen: sidebarOpen(request) };
}

export default function ShellLayout({ loaderData }: Route.ComponentProps) {
  return <Shell sidebarOpen={loaderData.sidebarOpen} />;
}
