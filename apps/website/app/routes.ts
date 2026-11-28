import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("health", "routes/health.ts"),
  route("theme", "routes/theme.ts"),
  // PROTOTYPE: throwaway Meal page variants.
  route("prototype/meal", "routes/prototype.meal.tsx"),
] satisfies RouteConfig;
