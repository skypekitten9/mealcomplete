# Coding Standards

## Migrations stay compatible with the live code

Every migration must work with the code that's currently live. Production migrations run before the new Worker is deployed, so for a short time the old code runs against the new schema. If a deploy fails after its migrations were applied, the old code keeps running against the new schema indefinitely.

Split breaking changes across deploys: add the new column in one deploy, and remove the old one in a later deploy. The same goes for renames, type changes and new `NOT NULL` constraints.

## Tests assert on HTTP responses

The website's integration tests send HTTP requests to the Worker's `fetch` handler and assert on what the response contains. Loaders, actions and Drizzle queries are covered through the responses they produce, so the tests keep passing when the implementation behind a route changes.

## Comments record what the code can't show

A comment gives a reason, a constraint or a gotcha that a reader couldn't work out from the code. Names and types carry the rest, so a function whose name and signature say what it does has no doc comment.
