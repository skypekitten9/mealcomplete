# Mealcomplete

Mealcomplete is a meal planner. Users combine Meals into a Meal Plan, and the goal is a Meal Plan that is nutritionally complete.

## Language

**Meal**:
A dish with ingredients and the nutritional values that go with them.
_Avoid_: Dish

**Ingredient**:
One entry in a Meal's ordered list of what goes into it, such as "200 g spaghetti".
_Avoid_: Item, component

**Recipe**:
The instructions for making a Meal, as an ordered list of Steps. A Meal has at most one Recipe, and may have none yet.
_Avoid_: Instructions, method

**Step**:
One instruction in a Recipe, such as "Boil the pasta for 10 minutes".
_Avoid_: Instruction, direction

**Meal Plan**:
A set of Meals a User has chosen, meant to be judged as a whole on how nutritionally complete it is.
_Avoid_: Plan, menu, schedule

**User**:
A person with their own account in Mealcomplete. A User owns their Meal Plans.
_Avoid_: Account, member, customer

## Codebase

**Module**:
A feature of the website app, such as Meals, in its own folder under `apps/website/app/modules/`. Other code reaches a Module only through its entry points, the files at its root; everything in its subfolders is hidden. Unlike a workspace package, a Module depends on the app's runtime.
_Avoid_: Package, feature folder
