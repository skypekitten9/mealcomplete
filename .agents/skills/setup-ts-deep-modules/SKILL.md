---
name: setup-ts-deep-modules
description: Wire dependency-cruiser into the website app so each Module under app/modules/ is a deep module, with implementation hidden in subfolders and reachable only through its entry-point files. User-invoked.
disable-model-invocation: true
---

# Setup TS Deep Modules

Make every **Module** in the website app a **deep module**: a lot of behaviour behind a small interface. A Module's public surface is its **entry points** (the files at the Module root), and everything in its subfolders is hidden. This skill installs [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) and the rules that make the entry points the only way in, then proves the rules bite.

For the vocabulary (deep module, interface, seam, depth), call the Skill tool with "codebase-design" and use its language throughout. "Module" is defined in `GLOSSARY.md`.

## Modules, not workspace packages

This repo is a pnpm workspace (`apps/*`, `packages/*`). Workspace packages already have an enforced public surface: their `package.json` `exports`. This skill is about the boundaries **inside** `apps/website`, where features such as Meals live. Features stay in the app as Modules, not as workspace packages, because they depend on the app's runtime: the D1 binding, the routes in `app/routes.ts`, and the Cloudflare test pool. Move a Module to `packages/` only once it no longer depends on the app; its entry points then become its `exports`.

## The shape this enforces

```
apps/website/app/
  routes/           ← thin: import Module entry points only
  modules/
    <name>/
      index.ts      ← an entry point (public). Import this from outside.
      server.ts     ← another entry point. Modules may expose SEVERAL.
      lib/          ← implementation: hidden from outside, free to import each other.
      tests/        ← co-located tests + fixtures (a subfolder, so private).
```

The public surface is the Module's **root files**, not one designated `index.ts`. By convention implementation lives in `lib/` and tests in `tests/`, giving every Module the same two-folder shape. The rule itself is general, though: _anything_ in _any_ subfolder is private, so you never extend the config to add a folder.

Four rules, all `error`:

1. **Entry-point boundary**: code outside a Module (routes, components, another Module) may import only that Module's entry points (its root files), never anything in its subfolders.
2. **Intra-module freedom**: a Module's own files import each other freely.
3. **Tests through the entry points**: files under `<module>/tests/` may import any Module's entry points and their own `tests/` fixtures, but never any Module's subfolder internals (not even their own). Integration tests across Modules are fine; deep imports are not.
4. **No cycles**: no dependency cycles.

**Entry points, not a barrel.** Because the public surface is _every_ root file, a Module can expose several small entry points (`index.ts`, `server.ts`) instead of funnelling everything through one giant `index.ts`. Barrel files that re-export a whole subtree are discouraged; keep entry points small and hide implementation in subfolders.

Layering (which Modules may depend on which) is a _different_ concern and is left as a commented stub in the config to fill in.

## Steps

All paths below are relative to `apps/website/` unless they start at the repo root. The repo uses Vite+ (`vp`) on top of pnpm: install with `vp add`, run `package.json` scripts with `vp run <script>`, and use `pnpm dlx` for one-off CLIs.

### 1. Check for existing config

Look for a `.dependency-cruiser.*` file in `apps/website/`. If one exists, do **not** overwrite it: merge the rules and the options in, and tell the user what you added.

**Done when:** you know whether a config already exists.

### 2. Install dependency-cruiser

From the repo root: `vp add -D dependency-cruiser --filter website`. The workspace uses `catalogMode: prefer`, so the version goes in the `pnpm-workspace.yaml` catalog and `apps/website/package.json` references `catalog:`.

**Done when:** `dependency-cruiser` is in `apps/website/package.json` `devDependencies` as `catalog:`.

### 3. Write the config

Copy [`dependency-cruiser.config.cjs`](./dependency-cruiser.config.cjs) to `apps/website/.dependency-cruiser.cjs`. `MODULES_ROOT` is already `app/modules`, relative to `apps/website/`, where the script runs. The config points at `tsconfig.json` so the `~/*` alias resolves; the rules are path-depth based and extension-agnostic, so nothing else needs adapting.

**Done when:** `apps/website/.dependency-cruiser.cjs` exists and the five forbidden rules are present.

### 4. Wire it into the checks

- Add a `lint:boundaries` script to `apps/website/package.json`: `depcruise app`.
- Add `vp run -r lint:boundaries` to the root `package.json` `ready` script, after `vp check`. `vp check` is a built-in and can't be extended, so don't try to hook into it. Do **not** touch `tsconfig` or add path aliases.

**Done when:** `vp run lint:boundaries` works in `apps/website/` and `ready` runs it.

### 5. Let Vitest find Module tests

`apps/website/vite.config.ts` only includes `tests/**/*.test.ts`. Add `app/modules/*/tests/**/*.test.ts` to `test.include` so Module tests run in the same Cloudflare pool as the rest.

**Done when:** `vp test` in `apps/website/` picks up a test under `app/modules/`.

### 6. Scaffold the example Module

Create a committed `app/modules/example/` as a copy-me template:

- `index.ts` is an entry point. Export one function that delegates to an internal file (so the Module is visibly _deep_, not a pass-through).
- `lib/impl.ts`: an internal file in a **subfolder**, imported by `index.ts`, not reachable from outside.
- `tests/example.test.ts` imports **only** `../index` (an entry point) and asserts against the public function. Follow the "Tests sit at seams" section of `CODING_STANDARDS.md`: this is the "Module's exported functions" seam.

Tell the user this is a starter template to copy or delete.

**Done when:** the example Module exists, exposes its behaviour through a root entry point, hides `impl` in a subfolder, and its test passes under `vp test`.

### 7. Prove the rules bite

This is the completion criterion for the whole skill: a config that doesn't fail on a violation is worthless.

1. Run `vp run lint:boundaries`. It must **pass** on the clean example.
2. Temporarily add a deep import to `tests/example.test.ts` (e.g. `import { thing } from "../lib/impl"`). Run `vp run lint:boundaries` again; it must **fail** with `tests-through-entrypoints`.
3. Revert the deep import. Run once more, and it must **pass**.

**Done when:** you have observed a pass, then a fail on the deep import, then a pass again. If step 2 does not fail, the rules are not wired correctly, so fix before finishing.

### 8. Document the convention

Write `app/modules/README.md` (next to the Modules it governs) covering: the `app/modules/<name>/` layout (entry points at the root, `lib/` for implementation, `tests/` for tests), "import only through a Module's entry points (its root files)", and how to run `vp run lint:boundaries`. **Discourage barrel files** explicitly: expose several small entry points instead of re-exporting a whole subtree through one index. Keep it to the copy-me snippet plus the four rules in one paragraph each.

Then add a **context pointer** to it from the root `AGENTS.md`. One line is enough, e.g. `Website features are deep Modules: see [apps/website/app/modules/README.md](./apps/website/app/modules/README.md) before adding or importing one.` This is what makes an agent discover the boundary rule instead of tripping over it.

**Done when:** `app/modules/README.md` exists and discourages barrels, and `AGENTS.md` links to it.

## Notes

- The config's `$1` back-references (dependency-cruiser's group matching) are what let a Module reach its own internals while outsiders can't. Don't flatten them into separate per-module rules.
- Public vs private is decided by **depth**: a Module's root files are entry points; anything in a subfolder is private. The conventional subfolders are `lib/` (implementation) and `tests/`, but the rule doesn't hardcode them: any subfolder is private, so a new folder never needs a config change. Adding an entry point is just adding a root file (no barrel).
- Modules are **flat**: one tier of immediate children under `app/modules/`. A Module's internals may nest as deep as you like; a Module may not contain another Module.
- Use `.cjs` (not `.js`) so the config's `module.exports` works in this `"type": "module"` app.
