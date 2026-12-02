import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { Link } from "react-router";
import type { MealListTab } from "./meal-list-query";

// Each tab is a link: the tab lives in the URL, so the loader picks the Meals.
export function MealListTabs({ tab, myMealCount }: { tab: MealListTab; myMealCount: number }) {
  return (
    <Tabs value={tab}>
      <TabsList variant="line">
        <TabsTrigger value="all" render={<Link to="/meals" />} nativeButton={false}>
          All public Meals
        </TabsTrigger>
        <TabsTrigger value="mine" render={<Link to="/meals?tab=mine" />} nativeButton={false}>
          {`My Meals (${myMealCount})`}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
