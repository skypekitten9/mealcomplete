# Coding Standards

## Migrations stay compatible with the live code

Every migration must work with the code that's currently live. Production migrations run before the new Worker is deployed, so for a short time the old code runs against the new schema. If a deploy fails after its migrations were applied, the old code keeps running against the new schema indefinitely.

Split breaking changes across deploys: add the new column in one deploy, and remove the old one in a later deploy. The same goes for renames, type changes and new `NOT NULL` constraints.

## Every behaviour has a test at a seam

A seam is an interface a test drives and observes without reaching inside: one the code's callers already use, or one built for substitution, such as an injected dependency. Tests at seams keep passing when the code behind them changes, which is what keeps Modules deep.

Test each behaviour change at the cheapest seam that can observe it, against the real D1 in the Workers pool. If no seam can observe it, the PR names the behaviour and the missing seam, so the gap is recorded instead of hidden.

This rule covers product code: `apps/` and `packages/`. Dev tooling under `scripts/` is exempt.

## Comments record what the code can't show

A comment gives a reason, a constraint or a gotcha that a reader couldn't work out from the code. Names and types carry the rest, so a function whose name and signature say what it does has no doc comment.
