import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { PageHeader } from "@workspace/ui/components/page-header";
import { PlusIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { useAccount } from "~/modules/auth";
import { ByLine } from "./by-line";
import type { MealListing, MealSummary } from "./list-meals.server";
import { MealCardSkeleton } from "./meal-card-skeleton";
import { MEAL_PAGE_SIZE, mealListPath } from "./meal-list-query";
import { MealListTabs } from "./meal-list-tabs";
import { MealListToolbar } from "./meal-list-toolbar";
import { MealsLayout } from "./meals-layout";
import { NoMealsYet } from "./no-meals-yet";
import { VisibilityBadge } from "./visibility-badge";

export function MealList({ listing }: { listing: MealListing }) {
  const { query, total, myMealCount } = listing;
  const canSignIn = useAccount().kind !== "unavailable";
  return (
    <MealsLayout>
      <PageHeader
        className="mb-0"
        title="Meals"
        description="Browse Meals to combine into a Meal Plan."
        actions={
          <>
            {canSignIn && myMealCount === null && (
              <Button
                variant="outline"
                render={<Link to="/sign-in?returnTo=%2Fmeals" />}
                nativeButton={false}
              >
                Sign in to create your own Meals
              </Button>
            )}
            {canSignIn && (
              <Button render={<Link to="/meals/new" />} nativeButton={false}>
                <PlusIcon data-icon="inline-start" />
                New Meal
              </Button>
            )}
          </>
        }
      />
      {myMealCount !== null && (
        <div className="mt-6">
          <MealListTabs tab={query.tab} myMealCount={myMealCount} />
        </div>
      )}
      {query.tab === "mine" && myMealCount === 0 ? (
        <NoMealsYet />
      ) : (
        <>
          <div className="mt-6">
            <MealListToolbar key={query.tab} query={query} total={total} />
          </div>
          {total === 0 && query.search ? (
            <p className="mt-6 text-muted-foreground">{`No Meals match "${query.search}".`}</p>
          ) : (
            <MealGrid key={mealListPath({ ...query, offset: 0 })} firstPage={listing} />
          )}
        </>
      )}
    </MealsLayout>
  );
}

const SKELETON_CARDS = 3;

function MealGrid({ firstPage }: { firstPage: MealListing }) {
  const fetcher = useFetcher<MealListing>();
  const [laterPages, setLaterPages] = useState<MealListing[]>([]);
  const pages = [firstPage, ...laterPages];
  const last = pages[pages.length - 1] ?? firstPage;
  const { nextPage } = last;
  const loading = fetcher.state !== "idle";

  const requested = useRef<string | null>(null);
  useEffect(() => {
    const page = fetcher.data;
    if (page && fetcher.state === "idle" && requested.current && requested.current === nextPage) {
      requested.current = null;
      setLaterPages((loaded) => [...loaded, page]);
    }
  }, [fetcher.data, fetcher.state, nextPage]);

  const loadMore = useCallback(() => {
    if (!nextPage || fetcher.state !== "idle") return;
    requested.current = nextPage;
    void fetcher.load(nextPage);
  }, [fetcher, nextPage]);

  const sentinel = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const element = sentinel.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [loadMore]);

  return (
    <>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pages.flatMap((page) =>
          page.meals.map((summary) => (
            <li key={summary.id}>
              <MealCard summary={summary} />
            </li>
          )),
        )}
        {loading &&
          Array.from({ length: SKELETON_CARDS }, (_, index) => (
            <li key={`skeleton-${index}`}>
              <MealCardSkeleton />
            </li>
          ))}
      </ul>
      {nextPage ? (
        <div className="mt-6 flex justify-center">
          <Link
            ref={sentinel}
            to={nextPage}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            onClick={(event) => {
              event.preventDefault();
              loadMore();
            }}
          >
            Show more Meals
          </Link>
        </div>
      ) : (
        last.total > MEAL_PAGE_SIZE && (
          <p className="mt-6 text-center text-sm text-muted-foreground">That's every Meal.</p>
        )
      )}
    </>
  );
}

function MealCard({ summary }: { summary: MealSummary }) {
  const hiddenIngredients = summary.ingredientCount - summary.ingredientPreview.length;

  return (
    <Link
      to={`/meals/${summary.id}`}
      className="block h-full rounded-2xl transition-shadow hover:ring-2 hover:ring-foreground/15"
    >
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg">{summary.name}</CardTitle>
          {summary.description && (
            <CardDescription className="line-clamp-2">{summary.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="mt-auto flex flex-col gap-3">
          {summary.ingredientPreview.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {summary.ingredientPreview.map((text, index) => (
                <Badge key={index} variant="secondary" className="max-w-full">
                  <span className="truncate">{text}</span>
                </Badge>
              ))}
              {hiddenIngredients > 0 && (
                <span className="px-1 py-0.5 text-xs text-muted-foreground">
                  {`+${hiddenIngredients} more`}
                </span>
              )}
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {`${plural(summary.ingredientCount, "Ingredient")} · ${plural(summary.stepCount, "Step")}`}
            </span>
            {!summary.hasRecipe && <Badge variant="outline">No Recipe yet</Badge>}
          </div>
          <div className="flex items-center justify-between gap-2">
            <ByLine creator={summary.creator} />
            {summary.can.seeVisibility && <VisibilityBadge visibility={summary.visibility} />}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function plural(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
