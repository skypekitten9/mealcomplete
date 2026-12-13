# Coding Standards

## Migrations stay compatible with the live code

Every migration must work with the code that's currently live. Production migrations run before the new Worker is deployed, so for a short time the old code runs against the new schema. If a deploy fails after its migrations were applied, the old code keeps running against the new schema indefinitely.

Split breaking changes across deploys: add the new column in one deploy, and remove the old one in a later deploy. The same goes for renames, type changes and new `NOT NULL` constraints.

## Every behaviour has a test at a seam

A seam is an interface a test drives and observes without reaching inside: one the code's callers already use, or one built for substitution, such as an injected dependency. Tests at seams keep passing when the code behind them changes, which is what keeps Modules deep.

Test each behaviour change at the cheapest seam that can observe it, against the real D1 in the Workers pool. If no seam can observe it, the PR names the behaviour and the missing seam, so the gap is recorded instead of hidden.

This rule covers product code: `apps/` and `packages/`. Dev tooling under `scripts/` is exempt.

## A Module's interface takes the narrowest thing it reads

A Module's server functions take only what they actually read, so the type states the dependency and a test passes exactly that.

- **Inputs are data, narrowly typed.** Pass the Viewer as `{ id, isAdmin } | null`, an id as a `string`, a form as `FormData`, and a URL as a `URL`. Don't pass a route's `args`, which hides what the function reads.
- **D1 is passed as `db`, not `context`,** when D1 is all the function needs. Tests use the real D1 from the Workers pool rather than a fake.
- **`context` stays only in a Module that keeps per-request state there.** That means state its own middleware sets, such as auth's session and the notices. Reading it back is that Module's implementation, so callers keep passing `context` and never see what's inside.
- **A cookie a Module owns is read from the `Request`.** The cookie is that Module's per-request state, like auth's `context`, so callers pass the `Request` and never see the cookie's name or format.
- **Import a collaborator; don't inject it, unless it has two adapters.** Auth's sign-in redirect is imported. The sign-in provider (WorkOS or the fake) is injected.

Routes do the translation: they identify the Viewer through auth, call `getD1(context)` and pass the D1 binding and the data in. A Module wraps the binding with `database(db)` itself, so its tests can pass `env.DB` without reaching the app's schema.

## Code carries no comments

The `mealcomplete/no-comments` lint rule rejects every comment except tool directives such as `oxlint-disable` and `@ts-expect-error`. Reasons belong in an ADR, `GLOSSARY.md`, the spec or the PR description.

## The cursor says how an element is used

- `pointer` for something clickable.
- `grab` for something draggable, and `grabbing` while it is being dragged.
- A `*-resize` cursor, such as `col-resize` or `e-resize`, for something resizable.
- `not-allowed` for something disabled.

The clickable and disabled cursors come from the `@layer base` block in `packages/ui/src/styles/globals.css`, so components and app code don't set `cursor-pointer`, `cursor-default` or `cursor-not-allowed`; the `mealcomplete/no-cursor-utility` lint rule rejects them. Only cursors with another meaning, like resize, are set on the component.

Disabled elements keep their pointer events, so the `not-allowed` cursor and tooltips still show. Don't add `pointer-events-none` for a disabled state; the same lint rule rejects it on a `disabled` variant. Guard hover, focus and active styles instead, e.g. `not-data-disabled:hover:` or `not-disabled:not-aria-disabled:hover:`. The `mealcomplete/guard-disabled-interaction` lint rule checks this within one class string; it can't see a `cva` variant string that sits apart from the base string's `disabled:` styles, so guard those by hand.

`aria-disabled` doesn't block clicks, and nothing else will. So an `aria-disabled` element doesn't carry an action (`href`, `onClick` or a `render` link) unless the handler itself refuses while disabled. Prefer native `disabled` where the element supports it. Use `aria-disabled` only when the element must stay focusable, such as to show a tooltip that says why it is disabled.
