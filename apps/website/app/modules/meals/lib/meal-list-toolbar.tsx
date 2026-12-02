import { Input } from "@workspace/ui/components/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { SearchIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { Form, useNavigate } from "react-router";
import { mealListPath, type MealListQuery, type MealListSort } from "./meal-list-query";

const sorts: { value: MealListSort; label: string }[] = [
  { value: "name", label: "A–Z" },
  { value: "newest", label: "Newest first" },
];

const SEARCH_DELAY_MS = 300;

// The query lives in the URL: changing it navigates, and the loader starts from the first page.
export function MealListToolbar({ query, total }: { query: MealListQuery; total: number }) {
  const navigate = useNavigate();
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typing.current), []);

  function show(change: Partial<MealListQuery>) {
    clearTimeout(typing.current);
    void navigate(mealListPath({ ...query, ...change, offset: 0 }), {
      replace: true,
      preventScrollReset: true,
    });
  }

  return (
    <Form
      method="get"
      action="/meals"
      role="search"
      className="flex flex-wrap items-center gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const search = new FormData(event.currentTarget).get("q");
        show({ search: typeof search === "string" ? search.trim() : "" });
      }}
    >
      {query.tab === "mine" && <input type="hidden" name="tab" value="mine" />}
      <div className="relative min-w-48 flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          name="q"
          aria-label="Search Meals"
          placeholder="Search by name or Ingredient"
          defaultValue={query.search}
          className="pl-9"
          onChange={(event) => {
            const search = event.currentTarget.value.trim();
            clearTimeout(typing.current);
            typing.current = setTimeout(() => show({ search }), SEARCH_DELAY_MS);
          }}
        />
      </div>
      <Select
        name="sort"
        items={sorts}
        value={query.sort}
        onValueChange={(sort) => {
          if (sort) show({ sort });
        }}
      >
        <SelectTrigger aria-label="Sort Meals">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {sorts.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
        {`${total} ${total === 1 ? "Meal" : "Meals"}`}
      </p>
    </Form>
  );
}
