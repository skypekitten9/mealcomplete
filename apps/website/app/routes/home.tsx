import { Badge } from "@workspace/ui/components/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Separator } from "@workspace/ui/components/separator";
import { DatabaseIcon, LeafIcon } from "lucide-react";
import { ThemeToggle } from "../components/theme-toggle";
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
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            {/* The theme's dark primary is a button fill and too dark to read as text on the card. */}
            <div className="flex items-center gap-2 text-primary dark:text-[oklch(0.7_0.13_166)]">
              <LeafIcon className="size-5" />
              <span className="text-sm font-medium">Mealcomplete</span>
            </div>
            <ThemeToggle />
          </div>
          <CardTitle className="font-heading text-2xl">
            Plan meals that cover everything you need
          </CardTitle>
          <CardDescription>
            Mealcomplete is a meal planner for building nutritionally complete Meal Plans. Combine
            Meals into a Meal Plan and see how well it covers what you need.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Separator />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <DatabaseIcon className="size-4" />
            <span>{loaderData.message}</span>
            <Badge variant="secondary" className="ml-auto">
              Status
            </Badge>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
