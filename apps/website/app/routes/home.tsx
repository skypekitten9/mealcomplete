import { getDb } from "../db/client.server";
import { statusMessage } from "../db/schema";
import type { Route } from "./+types/home";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Mealcomplete" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const row = await getDb(context).select().from(statusMessage).get();
  if (!row) throw new Response("No status message", { status: 500 });
  return { message: row.message };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Mealcomplete</h1>
      <p>{loaderData.message}</p>
    </main>
  );
}
