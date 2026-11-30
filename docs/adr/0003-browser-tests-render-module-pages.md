# Browser tests render a Module's outermost component, not the whole app

The `fetch` handler and a Module's exported functions both run on the server, so behaviour that only happens in the browser (state, effects, keys, keyboard handling) had no seam. Browser tests now render the outermost component a Module exports, usually a whole page such as `MealDetail`, in real Chromium through Vitest browser mode, inside a `createRoutesStub` router. They are a named `browser` project that `vp test` runs next to the `worker` project. One full-app test is the only test that runs the built Worker in a browser.

Props are hand-written values typed from the real loaders (`Meal` is derived from `findMeal`), so a change in what a loader returns fails `vp check`. "Against the real D1" in the coding standard applies to tests that read data. The HTTP tests already render the same components from seeded D1, so between them the two seams cover the page.

## Considered Options

- **Whole-app tests as the standard** (the built Worker, seeded D1 and Playwright for every behaviour). These cover the most, but each test needs a build and a server, and they are slow. We kept one as a sanity check: home page → Meal list → a Meal page, with no console errors. Add more only when PRs keep naming a gap only the whole app can see, such as a hydration mismatch or a journey across routes.
- **Rendering components inside `lib/`** in a fake DOM. That test reaches inside the Module and fixes its internals in place, and a fake DOM misses real browser behaviour.
- **A separate browser command.** It would be easy to forget, so a broken browser test would only show up in CI. Named projects give the same split: `vp test --project browser`, or a single file, while working.

## Consequences

- Layout (sizes, scrolling, how things look) has no automated test. It stays a manual check, with agent-browser evidence in the PR.
- React's `console.error` and `console.warn` fail every browser test, so duplicate keys and act() warnings can't pass silently.
