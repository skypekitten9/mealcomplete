# Giving the agent a browser

This is how you drive a page in the app, and ask it questions.

It uses [agent-browser](https://github.com/vercel-labs/agent-browser), a CLI
built for exactly this — one command per action, an answer on stdout.

## Once, per machine

```bash
npm install -g agent-browser --allow-scripts=agent-browser
agent-browser install
```

`--allow-scripts` lets the package's postinstall run, which npm blocks by
default.

## The dev server

Give the local D1 its tables once, then start the app in the background:

```bash
vp run website#db:migrate:local
vp run dev > /tmp/dev.log 2>&1 &
```

The examples below use `http://localhost:5173`, the dev server's default
address — if `/tmp/dev.log` shows a different one, use that.

Leave the dev server running when you finish: the session that started you
cleans it up. To stop a process early, stop it by the PID or background task
you started it with.

## Asking your own question

### Signing in

`vp run dev` resets the seeded Users (`apps/website/app/modules/seed/lib/seeded-users.ts`) on every start, so each session starts from the same state. Sign in as one by its email, from any page:

```bash
agent-browser open 'http://localhost:5173/sign-in?returnTo=/meals'
agent-browser wait --fn 'Object.keys(document.querySelector("main form button")).some(k => k.startsWith("__reactProps"))'
agent-browser click 'main form:has(input[value="cook@example.com"]) button'
agent-browser wait --text 'Signed in as Cora_Cook'
```

The dev bar in the bottom-right corner names who is signed in and switches to another seeded User without signing out. Any other email signs in a fresh person, who picks a Username first.

### Reading the page

A screenshot is pixels. To verify a fix you need a yes or a no, so read the
DOM:

```bash
agent-browser open http://localhost:5173/meals

# How many Meal cards came back?
agent-browser get count 'a[href^="/meals/"]'

# Wait for React to hydrate the link (see below), then open the first Meal.
agent-browser wait --fn 'Object.keys(document.querySelector("a[href^=\"/meals/\"]")).some(k => k.startsWith("__reactProps"))'
agent-browser click 'a[href^="/meals/"]'
agent-browser wait --url '**/meals/*'

# Tick its first Step.
agent-browser wait 'ol button'
agent-browser click 'ol button'

# Did the Step register as ticked?
agent-browser get attr 'ol button' aria-pressed

# What does the page say?
agent-browser get text main

# Did anything break?
agent-browser errors
agent-browser console
```

The commands worth knowing: `open`, `click`, `fill`,
`find <role|text|label|placeholder> …`, `wait`, `get text|html|attr|count|url`,
`is visible|enabled|checked`, `eval`, `snapshot` (the accessibility tree, with
refs), `screenshot`, `console`, `errors`, `close`. `agent-browser --help` has
the rest.

**Ask the page, do not ask the person.** A change you have not looked at is a
change you are reporting on trust.

Screenshots are PR evidence: a before and an after for a change that shows in
the UI.

## Two things that will bite you

**Hydration lags "networkidle".** The button is in the server HTML before
React attaches its `onClick`, so the first click can be a silent no-op. Before
clicking, wait until React has attached props to the element
(`__reactProps…` keys, as in the example above), or poll for the click's
effect and click again. Do not wait a fixed time.

**Vite re-optimizes on the first load.** On a fresh checkout, the first page
load discovers dependencies Vite has not pre-bundled, and pushes a full-page
reload a moment after the response has finished. Absorb it once against a
throwaway load before the real loop; otherwise it lands mid-interaction and
every click after it hits a page that is already navigating away.
