import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("meals", "routes/meals.tsx"),
  route("health", "routes/health.ts"),
  route("meals/:id", "routes/meal.tsx"),
  route("theme", "routes/theme.ts"),
] satisfies RouteConfig;
