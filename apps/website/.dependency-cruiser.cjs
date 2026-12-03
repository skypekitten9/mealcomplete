// @ts-check

const MODULES_ROOT = "app/modules";

const BROWSER_TEST_HELPER = "tests/browser/render-page.tsx";

const R = MODULES_ROOT;
const MODULE_INTERNALS = `^${R}/[^/]+/[^/]+/`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "entrypoint-boundary-from-app",
      comment:
        "App code may import a Module's entry points (its root files), but nothing inside its subfolders.",
      severity: "error",
      from: { pathNot: `^${R}/` },
      to: { path: MODULE_INTERNALS },
    },
    {
      name: "entrypoint-boundary-across-modules",
      comment:
        "A Module's own files import each other freely, but may reach OTHER Modules only through their entry points, never their internals.",
      severity: "error",
      from: { path: `^${R}/([^/]+)/`, pathNot: `^${R}/[^/]+/tests/` },
      to: {
        path: MODULE_INTERNALS,
        pathNot: `^${R}/$1/`,
      },
    },
    {
      name: "tests-through-entrypoints",
      comment:
        "A Module's tests exercise it through its entry points like everyone else: they may import any Module's entry points, their own tests/ fixtures and the browser tests' renderPage helper, but nothing else in the repo: never any Module's internals (not even their own) or other app code.",
      severity: "error",
      from: { path: `^${R}/([^/]+)/tests/` },
      to: {
        dependencyTypesNot: ["core"],
        couldNotResolve: false,
        pathNot: [
          "node_modules",
          `^${R}/[^/]+/[^/]+$`,
          `^${R}/$1/tests/`,
          `^${BROWSER_TEST_HELPER.replaceAll(".", "\\.")}$`,
        ],
      },
    },
    {
      name: "tests-folder-is-private",
      comment:
        "A Module's tests/ folder is reachable only from tests: nothing else may import fixtures.",
      severity: "error",
      from: { pathNot: `^${R}/[^/]+/tests/` },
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
  ],
  options: {
    parser: "swc",
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
    },
  },
};
