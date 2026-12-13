# Mealcomplete

Mealcomplete is a meal planner. Users combine Meals into a Meal Plan, and the goal is a Meal Plan that is nutritionally complete.

## Language

**Meal**:
A dish with ingredients and the nutritional values that go with them. A Meal is either **private**, seen only by the User who created it, or **public**, seen by everyone.
_Avoid_: Dish, recipe (for the whole dish)

**Built-in Meal**:
A public Meal that comes with Mealcomplete rather than being created by a User.
_Avoid_: Default meal, seed meal, starter meal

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

**Username**:
The unique name a User picks the first time they sign in, and can change later. It is shown on their public Meals.
_Avoid_: Display name, handle, nickname

**Admin**:
A User who may edit, remove or make private any public Meal. A Built-in Meal can only be edited or removed. An Admin never sees private Meals.
_Avoid_: Moderator, superuser

## Codebase

**Module**:
A feature of the website app, such as Meals, in its own folder under `apps/website/app/modules/`. Other code reaches a Module only through its entry points, the files at its root; everything in its subfolders is hidden. Unlike a workspace package, a Module depends on the app's runtime.
_Avoid_: Package, feature folder

**Shell**:
The shared sidebar and top bar around the Meal pages and Settings, defined once in the `shell` Module. Sign-in and choose-username are outside it.
_Avoid_: Layout, chrome, frame
