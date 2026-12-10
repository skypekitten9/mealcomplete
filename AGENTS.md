<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp run check` and `vp test` to format, lint, type check and test changes. `vp run check` generates the route types first, then runs `vp check`.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Coding standards

Read `CODING_STANDARDS.md` before writing a migration or a test.

When a feature adds something a User can have, extend the seed in `apps/website/app/modules/seed/` so the seeded Users show it.

Website features are deep Modules: see [apps/website/app/modules/README.md](./apps/website/app/modules/README.md) before adding or importing one.

## Subagents

Delegate read-only legwork whose answer you need but whose transcript you don't, and ask for paths, excerpts and conclusions:

- Surveying code before an edit (the Explore agent).
- Researching dependency docs or source, in `node_modules` or on the web.
- Running `vp run test:mutation` and reading its report: ask for the survivors only.

## Review before reporting a change complete

1. `vp run check`
2. `vp test`
3. `vp run test:mutation` (requires `jq`)

Steps 1 and 2 must pass. Step 3 is a review aid, not a gate: it mutates the lines your branch changed and lists the mutants your tests did not catch. Use the mutation-testing skill to read the report, then tighten a test or say why the behaviour is unspecified. Do not add it to `vp run ready`, CI or the pre-commit hook.

### About agent-browser

agent-browser lets you drive a real browser through the app from the
terminal: open a page, click, and read the DOM back. Use it to check a change
that `vp check` and `vp test` cannot see, and to answer a question about the
page yourself rather than asking the person you are working for. See
`docs/agents/agent-browser.md`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues at `skypekitten9/mealcomplete` via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Software factory

Labelling an issue or PR `agent:explore`, `agent:implement`, `agent:review` or `agent:implement-spec` hands it to a GitHub workflow that runs an agent through Sandcastle. See `docs/agents/software-factory.md`.

### Triage labels

Uses the default five triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
