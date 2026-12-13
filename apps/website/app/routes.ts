import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  // PROTOTYPE — Shell layout route
  layout("routes/prototype-shell.tsx", [
    route("meals", "routes/meals.tsx"),
    route("meals/new", "routes/new-meal.tsx"),
    route("meals/:id", "routes/meal.tsx"),
    route("meals/:id/edit", "routes/edit-meal.tsx"),
    route("settings", "routes/settings.tsx"),
  ]),
  route("sign-in", "routes/sign-in.tsx"),
  route("callback", "routes/callback.ts"),
  route("sign-out", "routes/sign-out.ts"),
  route("choose-username", "routes/choose-username.tsx"),
  route("health", "routes/health.ts"),
  route("theme", "routes/theme.ts"),
] satisfies RouteConfig;
