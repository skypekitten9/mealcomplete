import { buttonVariants } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Separator } from "@workspace/ui/components/separator";
import { ArrowRightIcon, LeafIcon } from "lucide-react";
import { Link } from "react-router";
import { AccountControl } from "../modules/auth";
import { CelebrateButton } from "../modules/celebrate";
import { ThemeToggle } from "../modules/theme";
import type { Route } from "./+types/home";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Mealcomplete" }];
}

export default function Home() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-brand">
              <LeafIcon className="size-5" />
              <span className="text-sm font-medium">Mealcomplete</span>
            </div>
            <div className="flex items-center gap-1">
              <CelebrateButton />
              <ThemeToggle />
              <AccountControl />
            </div>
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
          <Link to="/meals" className={buttonVariants({ className: "self-start" })}>
            Browse Meals
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
