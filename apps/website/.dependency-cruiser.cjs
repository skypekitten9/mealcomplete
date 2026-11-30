// @ts-check
// Deep-module enforcement for dependency-cruiser.
//
// Each Module under the modules root is a DEEP MODULE: a lot of behaviour
// behind a small interface. A Module's PUBLIC SURFACE is its ENTRY POINTS:
// the files at the Module root. Implementation lives in SUBFOLDERS and is
// private (by convention `lib/` for implementation and `tests/` for tests,
// though any subfolder is private). A Module may expose several small entry
// points (index.ts, client.ts, server.ts, …); prefer that over one giant
// barrel index.
//
// The only things you should ever need to edit here are MODULES_ROOT and BROWSER_TEST_HELPER.

/** Where Modules live, relative to apps/website. One immediate child dir per Module (flat, no nesting). */
const MODULES_ROOT = "app/modules";

/** The one file outside a Module that its tests may import: the browser test seam (ADR-0003). */
const BROWSER_TEST_HELPER = "tests/browser/render-page.tsx";

// --- derived patterns (no need to edit) -------------------------------------
const R = MODULES_ROOT;
/**
 * A Module's private internals: anything nested inside a Module subfolder.
 * The Module's root files are its entry points and are NOT matched here:
 * they stay importable from outside.
 */
const MODULE_INTERNALS = `^${R}/[^/]+/[^/]+/`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "entrypoint-boundary-from-app",
      comment:
        "App code may import a Module's entry points (its root files), but nothing inside its subfolders.",
      severity: "error",
      from: { pathNot: `^${R}/` }, // importer is NOT inside any Module
      to: { path: MODULE_INTERNALS },
    },
    {
      name: "entrypoint-boundary-across-modules",
      comment:
        "A Module's own files import each other freely, but may reach OTHER Modules only through their entry points, never their internals.",
      severity: "error",
      // importer is inside a Module ($1), but is not a test file
      from: { path: `^${R}/([^/]+)/`, pathNot: `^${R}/[^/]+/tests/` },
      to: {
        path: MODULE_INTERNALS,
        pathNot: `^${R}/$1/`, // same Module → intra-module freedom
      },
    },
    {
      name: "tests-through-entrypoints",
      comment:
        "A Module's tests exercise it through its entry points like everyone else: they may import any Module's entry points, their own tests/ fixtures and the browser tests' renderPage helper, but nothing else in the repo: never any Module's internals (not even their own) or other app code.",
      severity: "error",
      from: { path: `^${R}/([^/]+)/tests/` }, // a test file, in Module $1
      to: {
        dependencyTypesNot: ["core"],
        couldNotResolve: false, // export-map subpaths such as vite-plus/test, which aren't repo files
        pathNot: [
          "node_modules", // packages
          `^${R}/[^/]+/[^/]+$`, // any Module's entry points
          `^${R}/$1/tests/`, // own tests/ fixtures
          `^${BROWSER_TEST_HELPER.replaceAll(".", "\\.")}$`,
        ],
      },
    },
    {
      name: "tests-folder-is-private",
      comment:
        "A Module's tests/ folder is reachable only from tests: nothing else may import fixtures.",
      severity: "error",
      from: { pathNot: `^${R}/[^/]+/tests/` }, // importer is not itself a test
      to: { path: `^${R}/[^/]+/tests/` },
    },
    {
      name: "no-circular",
      comment:
        "No dependency cycles. Scope to `^${R}/` if you want to allow cycles outside Modules.",
      severity: "error",
      from: {},
      to: { circular: true },
    },

    // --- Layering (optional, off by default) ----------------------------------
    // Interface-hiding controls HOW you import (through the entry points).
    // Layering controls WHICH Modules may depend on which. Add your own rules
    // here, e.g.:
    //
    // {
    //   name: "meals-may-not-depend-on-meal-plans",
    //   severity: "error",
    //   from: { path: `^${R}/meals/` },
    //   to:   { path: `^${R}/meal-plans/` },
    // },
  ],
  options: {
    // TypeScript 7 lacks the compiler API dependency-cruiser needs, so it parses TS with swc instead.
    parser: "swc",
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
    },
  },
};
