import { Button } from "@workspace/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty";
import { CookingPotIcon, PlusIcon } from "lucide-react";
import { Link } from "react-router";

export function NoMealsYet() {
  return (
    <Empty className="mt-6 border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CookingPotIcon />
        </EmptyMedia>
        <EmptyTitle>You haven't created any Meals yet.</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button render={<Link to="/meals/new" />} nativeButton={false}>
          <PlusIcon data-icon="inline-start" />
          Create your first Meal
        </Button>
      </EmptyContent>
    </Empty>
  );
}
