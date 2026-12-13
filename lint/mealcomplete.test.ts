// oxlint-disable mealcomplete/no-cursor-utility, mealcomplete/guard-disabled-interaction
import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, it } from "vite-plus/test";
import plugin from "./mealcomplete.js";

RuleTester.describe = describe;
RuleTester.it = it;

const noComments = plugin.rules["no-comments"];
const tester = new RuleTester();

tester.run("no-comments", noComments, {
  valid: [
    "const meal = 1;",
    "// oxlint-disable-next-line no-console\nconsole.log(1);",
    "/* oxlint-disable */\nconst meal = 1;",
    "// eslint-disable-next-line no-console\nconsole.log(1);",
    "/* eslint-enable */",
    "// oxlint-enable no-console",
    "// eslint-disable-line no-console",
    "// @ts-expect-error the value is a number\nconst meal = 1;",
    "// @ts-ignore\nconst meal = 1;",
    "// @ts-check",
    "// @ts-nocheck",
    "// @vitest-environment node",
    "/** @vitest-environment node */",
    '/// <reference types="vite/client" />',
    "/** @jsxImportSource react */",
    "const meal = /* @__PURE__ */ make();",
    "const meal = /* #__PURE__ */ make();",
    "// prettier-ignore\nconst meal = [1,2];",
    "// oxfmt-ignore\nconst meal = [1,2];",
    "/* istanbul ignore next */",
    "/* v8 ignore next */",
    "/* c8 ignore next */",
    "// Stryker disable next-line all",
    "// Stryker restore all",
    "/** @type {import('vite').UserConfig} */\nexport default {};",
    "/** @satisfies {Record<string, number>} */\nexport default {};",
    "const url = 'https://example.com/path';",
    "const pattern = /a\\/\\/b/;",
    "const text = `// not a comment`;",
  ],
  invalid: [
    {
      code: "// A reason\nconst meal = 1;",
      errors: [{ messageId: "noComments", line: 1, column: 0, endLine: 1, endColumn: 11 }],
    },
    {
      code: "/** Loads a Meal. */\nexport function load() {}",
      errors: [{ messageId: "noComments", line: 1, column: 0 }],
    },
    {
      code: "const meal = 1; // trailing",
      errors: [{ messageId: "noComments", line: 1, column: 16 }],
    },
    {
      code: "/*\n * Several\n * lines\n */",
      errors: [{ messageId: "noComments", line: 1, column: 0, endLine: 4, endColumn: 3 }],
    },
    {
      code: "const el = <div>{/* in JSX */}</div>;",
      filename: "meal.tsx",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// First\n// Second\nconst meal = 1;",
      errors: [
        { messageId: "noComments", line: 1 },
        { messageId: "noComments", line: 2 },
      ],
    },
    {
      code: "// TODO oxlint-disable later",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// see @ts-ignore below",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// / <reference is quoted here",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "/* / <reference types='vite/client' /> */",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// oxlint is the linter",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "/** @typedef {string} Meal */",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// oxlint-disabled because the rule is noisy",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// prettier-ignored lines read badly",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// Stryker disabled here",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "/** @type {Meal} the meal the page shows */",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "/**\n * @type {Meal}\n * The meal the page shows.\n */",
      errors: [{ messageId: "noComments" }],
    },
    {
      code: "// @ts-checked",
      errors: [{ messageId: "noComments" }],
    },
  ],
});

tester.run("no-cursor-utility", plugin.rules["no-cursor-utility"], {
  valid: [
    'const className = "flex items-center";',
    'const className = "cursor-col-resize in-data-[side=left]:cursor-w-resize";',
    'const className = "cursor-grab active:cursor-grabbing";',
    'const className = "[&_svg]:pointer-events-none pointer-events-none";',
    'const className = "not-data-disabled:hover:bg-muted";',
    'const className = "cursor-pointers";',
    "const meal = 1;",
  ],
  invalid: [
    {
      code: 'const className = "flex cursor-pointer";',
      errors: [{ messageId: "noCursorUtility" }],
    },
    {
      code: 'const className = "cursor-default flex";',
      errors: [{ messageId: "noCursorUtility" }],
    },
    {
      code: 'const className = "disabled:cursor-not-allowed";',
      errors: [{ messageId: "noCursorUtility" }],
    },
    {
      code: "const className = `flex ${extra} cursor-pointer`;",
      errors: [{ messageId: "noCursorUtility" }],
    },
    {
      code: 'const className = "disabled:pointer-events-none";',
      errors: [{ messageId: "noDisabledPointerEvents" }],
    },
    {
      code: 'const className = "flex aria-disabled:pointer-events-none";',
      errors: [{ messageId: "noDisabledPointerEvents" }],
    },
    {
      code: 'const className = "group-data-[disabled=true]:pointer-events-none";',
      errors: [{ messageId: "noDisabledPointerEvents" }],
    },
    {
      code: 'const className = "data-disabled:pointer-events-none cursor-default";',
      errors: [{ messageId: "noCursorUtility" }, { messageId: "noDisabledPointerEvents" }],
    },
  ],
});

tester.run("guard-disabled-interaction", plugin.rules["guard-disabled-interaction"], {
  valid: [
    'const className = "hover:bg-muted focus:bg-accent";',
    'const className = "disabled:opacity-50 not-disabled:hover:bg-muted";',
    'const className = "disabled:opacity-50 not-data-disabled:hover:bg-muted";',
    'const className = "data-disabled:opacity-50 not-data-disabled:focus:bg-accent";',
    'const className = "aria-disabled:opacity-50 not-aria-disabled:active:bg-muted";',
    'const className = "disabled:opacity-50 aria-disabled:opacity-50 not-disabled:not-aria-disabled:hover:bg-muted";',
    'const className = "disabled:opacity-50 dark:not-data-disabled:hover:bg-input/50";',
    'const className = "disabled:opacity-50 focus-visible:ring-2 group-hover:bg-muted";',
    'const className = "group-data-[disabled=true]:opacity-50 peer-disabled:opacity-50 hover:bg-muted";',
    'const className = "not-disabled:opacity-100 hover:bg-muted";',
    'const className = "data-[state=open]:opacity-50 [&:hover]:bg-muted hover:bg-muted";',
    "const meal = 1;",
  ],
  invalid: [
    {
      code: 'const className = "disabled:opacity-50 hover:bg-muted";',
      errors: [
        {
          messageId: "guardDisabledInteraction",
          data: { token: "hover:bg-muted", guard: "not-disabled" },
        },
      ],
    },
    {
      code: 'const className = "focus:bg-accent data-disabled:opacity-50";',
      errors: [
        {
          messageId: "guardDisabledInteraction",
          data: { token: "focus:bg-accent", guard: "not-data-disabled" },
        },
      ],
    },
    {
      code: 'const className = "aria-disabled:opacity-50 not-data-disabled:hover:text-foreground";',
      errors: [
        {
          messageId: "guardDisabledInteraction",
          data: { token: "not-data-disabled:hover:text-foreground", guard: "not-aria-disabled" },
        },
      ],
    },
    {
      code: 'const className = "disabled:opacity-50 not-disabled:hover:bg-muted active:bg-muted";',
      errors: [
        {
          messageId: "guardDisabledInteraction",
          data: { token: "active:bg-muted", guard: "not-disabled" },
        },
      ],
    },
    {
      code: 'const className = "disabled:opacity-50 dark:data-open:hover:bg-muted";',
      errors: [{ messageId: "guardDisabledInteraction" }],
    },
    {
      code: 'const className = "data-[x=a:b]:p-1 disabled:opacity-50 hover:bg-muted";',
      errors: [{ messageId: "guardDisabledInteraction" }],
    },
    {
      code: "const className = `disabled:opacity-50 ${extra} hover:bg-muted`;",
      errors: [{ messageId: "guardDisabledInteraction" }],
    },
  ],
});
