# Host on Cloudflare Workers with D1, not Supabase/Postgres

Mealcomplete runs as a React Router app on Cloudflare Workers, with D1 (SQLite) as its database, created in the EU jurisdiction. We chose a single platform with a flat $5/month first paid step over a static Vite app backed by Supabase. Supabase gets running faster on day one, but its free projects pause after 7 days without activity and its first paid step is $25/month. With Workers, server code is plain TypeScript, which gives domain logic such as nutrition calculations a testable home instead of pushing it into the browser or SQL policies.

## Considered Options

- **Static Vite app + Supabase (Postgres, Auth, Storage).** Least backend code, but access control lives in row-level security policies, the free tier pauses, and costs jump straight to $25/month.
- **React Router on Workers + external Postgres (Neon/Supabase via Hyperdrive).** Lowest lock-in, but the most moving parts: two providers and a connection layer.

## Consequences

- The database is SQLite, not Postgres. Moving off D1 later means a data migration and possibly rewriting queries.
- Authentication isn't bundled. We'll add it ourselves (planned: Better Auth on D1) in the first slice that needs it.
- D1's jurisdiction can't change after the database is created, so the EU choice is effectively permanent for this database.
- The free tier allows 100K Worker requests/day, 10 ms CPU per request and 500 MB per database, and queries fail when the daily limit is hit. The upgrade path is the $5/month Workers Paid plan.
