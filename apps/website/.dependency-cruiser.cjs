// @ts-check

const MODULES_ROOT = "app/modules";

const BROWSER_TEST_HELPER = "tests/browser/render-page.tsx";

const MODULE_INTERNALS = `^${MODULES_ROOT}/[^/]+/[^/]+/`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "entrypoint-boundary-from-app",
      comment:
        "App code may import a Module's entry points (its root files), but nothing inside its subfolders.",
      severity: "error",
      from: { pathNot: `^${MODULES_ROOT}/` },
      to: { path: MODULE_INTERNALS },
    },
    {
      name: "entrypoint-boundary-across-modules",
      comment:
        "A Module's own files import each other freely, but may reach OTHER Modules only through their entry points, never their internals.",
      severity: "error",
      from: { path: `^${MODULES_ROOT}/([^/]+)/`, pathNot: `^${MODULES_ROOT}/[^/]+/tests/` },
      to: {
        path: MODULE_INTERNALS,
        pathNot: `^${MODULES_ROOT}/$1/`,
      },
    },
    {
      name: "tests-through-entrypoints",
      comment:
        "A Module's tests exercise it through its entry points like everyone else: they may import any Module's entry points, their own tests/ fixtures and the browser tests' renderPage helper, but nothing else in the repo: never any Module's internals (not even their own) or other app code.",
      severity: "error",
      from: { path: `^${MODULES_ROOT}/([^/]+)/tests/` },
      to: {
        dependencyTypesNot: ["core"],
        couldNotResolve: false,
        pathNot: [
          "node_modules",
          `^${MODULES_ROOT}/[^/]+/[^/]+$`,
          `^${MODULES_ROOT}/$1/tests/`,
          `^${BROWSER_TEST_HELPER.replaceAll(".", "\\.")}$`,
        ],
      },
    },
    {
      name: "tests-folder-is-private",
      comment:
        "A Module's tests/ folder is reachable only from tests: nothing else may import fixtures.",
      severity: "error",
      from: { pathNot: `^${MODULES_ROOT}/[^/]+/tests/` },
      to: { path: `^${MODULES_ROOT}/[^/]+/tests/` },
    },
    {
      name: "no-circular",
      comment:
        "No dependency cycles. Scope to `^${MODULES_ROOT}/` if you want to allow cycles outside Modules.",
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
