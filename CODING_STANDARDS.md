# Coding Standards

## Migrations stay compatible with the live code

Every migration must work with the code that's currently live. Production migrations run before the new Worker is deployed, so for a short time the old code runs against the new schema. If a deploy fails after its migrations were applied, the old code keeps running against the new schema indefinitely.

Split breaking changes across deploys: add the new column in one deploy, and remove the old one in a later deploy. The same goes for renames, type changes and new `NOT NULL` constraints.

## Tests sit at seams

A seam is the public interface a test observes behaviour through, without reaching inside. This repo has two:

- **The Worker's `fetch` handler**, the default. Route behaviour (loaders, actions, cookies, status codes) is tested by sending HTTP requests and asserting on the response, so the tests keep passing when the implementation behind a route changes. A behaviour you check by hand over HTTP belongs in one of these tests.
- **A module's exported functions**, for logic that doesn't need a request, such as a calculation over a Meal Plan. Test it by calling the function directly, and keep one HTTP test showing the route uses it.

Prefer an existing seam to a new one. A test at any other point (an internal helper, a component on its own, a mocked database) needs a reason neither seam can give.

## Comments record what the code can't show

A comment gives a reason, a constraint or a gotcha that a reader couldn't work out from the code. Names and types carry the rest, so a function whose name and signature say what it does has no doc comment.
