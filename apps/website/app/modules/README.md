# Modules

Each folder here is a **Module** (see `GLOSSARY.md`): a website feature built as a deep module, with a lot of behaviour behind a small interface. Modules are flat: one folder per Module, and a Module never contains another Module.

```
app/modules/<name>/
  index.ts         ← entry point: client-safe exports (components, hooks)
  index.server.ts  ← entry point: server-only exports (loaders' data, actions)
  lib/             ← implementation, hidden from outside the Module
  tests/           ← tests and their fixtures, through the entry points only
```

`example/` is a copy-me template. Copy it to start a Module, or delete it once real Modules show the shape.

The `.server` suffix makes React Router fail the build if client code imports that entry point. Use it for anything that touches D1 or other Worker-only APIs.

**Import only through entry points.** Code outside a Module (routes, `root.tsx`, other Modules) may import only that Module's entry points, which are its root files. Everything in a subfolder is private. To expose something new, add or extend a root file.

**Avoid barrel files.** Don't re-export a whole subtree through one `index.ts`. Give a Module several small entry points, each exporting only what callers need, so its interface stays small.

## Rules

`vp run lint:boundaries` (from `apps/website/`, and part of the root `ready` script) runs dependency-cruiser with `apps/website/.dependency-cruiser.cjs`. All four rules are errors:

1. **Entry-point boundary.** Code outside a Module may import only its root files, never anything in its subfolders.
2. **Intra-module freedom.** A Module's own files import each other freely.
3. **Tests through the entry points.** Files in `<name>/tests/` may import any Module's entry points and their own `tests/` fixtures, but never a Module's internals, not even their own. Nothing outside `tests/` may import a fixture.
4. **No cycles.** No dependency cycles anywhere in `app/`.

Tests in `<name>/tests/**/*.test.ts` run with `vp test` in the same Cloudflare pool as `apps/website/tests/`. Follow "Tests sit at seams" in `CODING_STANDARDS.md`: Module tests are the "module's exported functions" seam, and route behaviour still belongs in the HTTP tests.
