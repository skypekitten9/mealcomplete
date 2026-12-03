import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { Link } from "react-router";
import type { MealListTab } from "./meal-list-query";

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
