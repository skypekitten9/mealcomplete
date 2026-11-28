import { getDb } from "../db/client.server";
import { statusMessage } from "../db/schema";
import { useSearchParams } from "react-router";
import { options, ThemeOptionView } from "../prototype-theme/options";
import { PrototypeSwitcher } from "../prototype-theme/switcher";
import "../prototype-theme/prototype-theme.css";
import type { Route } from "./+types/home";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Mealcomplete" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const row = await getDb(context).select().from(statusMessage).get();
  if (!row) throw new Response("No status message", { status: 500 });
  return { message: row.message };
}

// PROTOTYPE (throwaway, issue #11): the welcome page in each theme option, light and dark side by side.
export default function Home({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams();
  const option = options.find((o) => o.key === searchParams.get("variant")) ?? options[0];
  return (
    <>
      <ThemeOptionView option={option} message={loaderData.message} />
      <PrototypeSwitcher
        variants={options.map((o) => o.key)}
        current={option.key}
        label={`${option.name} · preset ${option.code}`}
      />
    </>
  );
}
