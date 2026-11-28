# Mealcomplete

Mealcomplete is a meal planner: Users combine Meals into a Meal Plan, aiming for a Meal Plan that is nutritionally complete. Domain terms are defined in [`GLOSSARY.md`](GLOSSARY.md), and architecture decisions live in [`docs/adr/`](docs/adr/).

The app in [`apps/website`](apps/website) is a [React Router](https://reactrouter.com/) (framework mode) app that runs on Cloudflare Workers, with a D1 (SQLite) database accessed through [Drizzle](https://orm.drizzle.team/). [ADR 0001](docs/adr/0001-cloudflare-workers-d1-hosting.md) explains why. The repo is a [Vite+](https://viteplus.dev/) monorepo, and all tooling runs through the `vp` CLI.

## Getting started

```bash
vp install                              # install dependencies, generate Worker and route types
vp run website#db:migrate:local         # create the local D1 database and apply migrations
vp run dev                              # start the app at http://localhost:5173
```
