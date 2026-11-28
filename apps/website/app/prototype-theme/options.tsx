// PROTOTYPE (throwaway, issue #11): four shadcn Base UI theme options for Mealcomplete, rendered
// on the existing `/` route and switchable via `?variant=a|b|c|d`. Each option has its own copy of
// the shadcn components (the style changes their classes) and its own icon library. Not for main.
import type { ComponentType, ReactNode } from "react";
import { Leaf, CalendarDays, ArrowRight } from "lucide-react";
import { LeafIcon, CalendarDotsIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { IconLeaf, IconCalendarWeek, IconArrowRight } from "@tabler/icons-react";
import { RiLeafLine, RiCalendarLine, RiArrowRightLine } from "@remixicon/react";
import * as A from "./option-a";
import * as B from "./option-b";
import * as C from "./option-c";
import * as D from "./option-d";

type Kit = typeof A;
type Icon = ComponentType<{ className?: string }>;

export type ThemeOption = {
  key: string;
  name: string;
  code: string;
  summary: string;
  kit: Kit;
  icons: { brand: Icon; plan: Icon; go: Icon };
};

export const options: ThemeOption[] = [
  {
    key: "a",
    name: "Fresh: Maia, olive + emerald, Nunito Sans, large radius, Lucide",
    code: "b2C8AFyOO",
    summary: "Soft, rounded, generous spacing. Green produce-market feel.",
    kit: A,
    icons: { brand: Leaf, plan: CalendarDays, go: ArrowRight },
  },
  {
    key: "a2",
    name: "A + body text contrast + brighter dark primary (button text dark)",
    code: "b2C8AFyOO + override",
    summary:
      "Muted text ~6:1 / ~9:1; dark --primary oklch(0.7 0.13 166) with dark --primary-foreground.",
    kit: A,
    icons: { brand: Leaf, plan: CalendarDays, go: ArrowRight },
  },
  {
    key: "a3",
    name: "A + body text contrast; only the label is brighter in dark (page-level)",
    code: "b2C8AFyOO + override",
    summary:
      "Muted text ~6:1 / ~9:1; tokens untouched otherwise, brand label gets its own dark-mode green.",
    kit: A,
    icons: { brand: Leaf, plan: CalendarDays, go: ArrowRight },
  },
  {
    key: "b",
    name: "Kitchen: Vega, stone + orange, DM Sans / Lora headings, Phosphor",
    code: "b4D1C0v6Yq",
    summary: "Classic shadcn geometry, warm neutrals, serif headings like a cookbook.",
    kit: B,
    icons: { brand: LeafIcon, plan: CalendarDotsIcon, go: ArrowRightIcon },
  },
  {
    key: "c",
    name: "Clinical: Nova, zinc + teal, Geist, small radius, Tabler",
    code: "b5cRetKS0",
    summary: "Compact and cool. Reads like a nutrition tracker or dashboard.",
    kit: C,
    icons: { brand: IconLeaf, plan: IconCalendarWeek, go: IconArrowRight },
  },
  {
    key: "d",
    name: "Bold: Lyra, taupe + lime, Space Grotesk, no radius, Remix Icon",
    code: "b3RsBc8H2",
    summary: "Boxy, sharp, technical type. The most opinionated of the four.",
    kit: D,
    icons: { brand: RiLeafLine, plan: RiCalendarLine, go: RiArrowRightLine },
  },
];

function Pane({ dark, children }: { dark: boolean; children: ReactNode }) {
  return (
    <section
      className={`${dark ? "dark" : ""} bg-background text-foreground font-sans flex min-h-screen flex-1 items-center justify-center p-8`}
    >
      {children}
    </section>
  );
}

function Welcome({
  option,
  message,
  mode,
}: {
  option: ThemeOption;
  message: string;
  mode: string;
}) {
  const { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } = option.kit;
  const { Button, Badge, Separator } = option.kit;
  const { brand: Brand, plan: Plan, go: Go } = option.icons;
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="proto-brand text-primary flex items-center gap-2">
            <Brand className="size-5" />
            <span className="text-sm font-medium">Mealcomplete</span>
          </div>
          <Badge variant="secondary">{mode}</Badge>
        </div>
        <CardTitle className="font-heading text-2xl">
          Plan meals that cover everything you need
        </CardTitle>
        <CardDescription>
          Mealcomplete is a meal planner for building nutritionally complete Meal Plans. Pick your
          Meals for the week and see at a glance which nutrients are covered.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Separator className="mb-4" />
        <div className="text-muted-foreground flex items-center gap-2 text-sm">
          <Plan className="size-4" />
          <span>Status: {message}</span>
        </div>
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button>
          Start a Meal Plan
          <Go data-icon="inline-end" />
        </Button>
        <Button variant="outline">Browse Meals</Button>
      </CardFooter>
    </Card>
  );
}

export function ThemeOptionView({ option, message }: { option: ThemeOption; message: string }) {
  return (
    <div data-theme-option={option.key} className="flex min-h-screen flex-col md:flex-row">
      <Pane dark={false}>
        <Welcome option={option} message={message} mode="Light" />
      </Pane>
      <Pane dark>
        <Welcome option={option} message={message} mode="Dark" />
      </Pane>
    </div>
  );
}
