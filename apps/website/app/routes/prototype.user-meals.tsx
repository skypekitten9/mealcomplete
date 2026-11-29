// PROTOTYPE (#24): three variants of the in-app flow for User-created Meals, switchable via
// ?variant=A|B|C, viewed as ?as=visitor|anna|bo. Seeded with the real Built-in Meals from D1 plus
// in-memory User Meals. Nothing is saved: reload to reset.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { PrototypeSwitcher } from "../components/prototype-switcher";
import { findMeal, listMeals } from "../modules/meals/index.server";
import { StatePanel } from "../prototype-user-meals/shared";
import {
  seedUserMeals,
  useProtoStore,
  VIEWER_LABELS,
  VIEWERS,
  type ProtoMeal,
  type Screen,
} from "../prototype-user-meals/store";
import { VariantA } from "../prototype-user-meals/variant-a";
import { VariantB } from "../prototype-user-meals/variant-b";
import { VariantC } from "../prototype-user-meals/variant-c";
import type { Route } from "./+types/prototype.user-meals";

export function meta(): Route.MetaDescriptors {
  return [{ title: "PROTOTYPE: User-created Meals" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const summaries = await listMeals(context);
  const builtIn = await Promise.all(summaries.map((s) => findMeal(context, String(s.id))));
  const meals: ProtoMeal[] = builtIn.flatMap((m) =>
    m
      ? [
          {
            id: m.id,
            name: m.name,
            description: m.description,
            ingredients: m.ingredients,
            steps: m.recipe?.steps ?? [],
            createdBy: null,
            visibility: "public" as const,
          },
        ]
      : [],
  );
  return { meals: [...meals, ...seedUserMeals(Math.max(0, ...meals.map((m) => m.id)) + 1)] };
}

const VARIANTS = [
  { key: "A", name: "Tabs and pages" },
  { key: "B", name: "Library sidebar" },
  { key: "C", name: "Table and wizard" },
];

export default function PrototypeUserMeals({ loaderData }: Route.ComponentProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const variant = searchParams.get("variant") ?? "A";
  const as = searchParams.get("as") ?? "anna";
  const viewer = VIEWERS[as] ?? VIEWERS.anna;
  const store = useProtoStore(loaderData.meals, viewer);
  const [screen, setScreen] = useState<Screen>({ kind: "list" });

  function setAs(next: string) {
    const params = new URLSearchParams(searchParams);
    params.set("as", next);
    setSearchParams(params, { replace: true, preventScrollReset: true });
  }

  // Switching who you are drops you back on the list: the open Meal may be invisible to them.
  useEffect(() => {
    setScreen({ kind: "list" });
    store.clearNotice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [as]);

  const props = {
    store,
    viewer,
    screen,
    go: (next: Screen) => {
      setScreen(next);
      window.scrollTo(0, 0);
    },
    // Sign-in screens are out of this prototype's scope: signing in just becomes anna.
    signIn: () => setAs("anna"),
  };

  return (
    <>
      {variant === "A" && <VariantA {...props} />}
      {variant === "B" && <VariantB {...props} />}
      {variant === "C" && <VariantC {...props} />}
      <StatePanel store={store} viewer={viewer} />
      <PrototypeSwitcher
        variants={VARIANTS}
        current={variant}
        extra={
          <select
            value={as}
            onChange={(e) => setAs(e.target.value)}
            className="rounded-full bg-background/20 px-2 py-0.5 text-xs"
            aria-label="View as"
          >
            {Object.entries(VIEWER_LABELS).map(([key, label]) => (
              <option key={key} value={key} className="text-foreground">
                as {label}
              </option>
            ))}
          </select>
        }
      />
    </>
  );
}
