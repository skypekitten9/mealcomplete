import { useRouteLoaderData } from "react-router";
import type { Account } from "./account";

export function useAccount(): Account {
  return useRouteLoaderData<{ account?: Account }>("root")?.account ?? { kind: "unavailable" };
}
