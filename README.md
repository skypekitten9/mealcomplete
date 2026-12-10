# Mealcomplete

Mealcomplete is a meal planner: Users combine Meals into a Meal Plan, aiming for a Meal Plan that is nutritionally complete. Domain terms are defined in [`GLOSSARY.md`](GLOSSARY.md), and architecture decisions live in [`docs/adr/`](docs/adr/).

The app in [`apps/website`](apps/website) is a [React Router](https://reactrouter.com/) (framework mode) app that runs on Cloudflare Workers, with a D1 (SQLite) database accessed through [Drizzle](https://orm.drizzle.team/). [ADR 0001](docs/adr/0001-cloudflare-workers-d1-hosting.md) explains why. The repo is a [Vite+](https://viteplus.dev/) monorepo, and all tooling runs through the `vp` CLI.

## Getting started

```bash
vp install                              # install dependencies, generate Worker and route types
vp run dev                              # migrate and seed the local D1, then start the app at http://localhost:5173
vp run dev:staging                      # ...or sign in through WorkOS Staging (docs/cloudflare-one-time-setup.md)
```

## Testing

```bash
vp test                                 # unit and Worker tests
vp run test:mutation                    # Stryker mutation testing on the lines your branch changed
vp run test:mutation <path>             # ...or on whole files or directories
```

Mutation testing needs [`jq`](https://jqlang.org/) on your PATH (`sudo apt install jq` or `brew install jq`); the command checks before it starts. It writes `reports/mutation/mutation.html` for browsing. It's a review aid, not a gate, so it isn't part of `vp run ready`.
