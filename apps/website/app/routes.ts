import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("meals", "routes/meals.tsx"),
  route("meals/:id", "routes/meal.tsx"),
  route("health", "routes/health.ts"),
  route("theme", "routes/theme.ts"),
  // PROTOTYPE (#24): throwaway User-created Meals flow.
  route("prototype/user-meals", "routes/prototype.user-meals.tsx"),
] satisfies RouteConfig;
