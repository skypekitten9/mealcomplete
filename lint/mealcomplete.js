import { definePlugin, defineRule } from "vite-plus/lint/plugins";

const arbitraryColor = /-\[(?:#|(?:oklch|oklab|lch|lab|rgba?|hsla?|color)\()/;

const noArbitraryColor = defineRule({
  meta: {
    messages: {
      noArbitraryColor:
        "Use a theme colour class. If the theme lacks the colour, add a token to packages/ui/src/styles/globals.css.",
    },
  },
  create(context) {
    const check = (node, text) => {
      if (arbitraryColor.test(text)) context.report({ node, messageId: "noArbitraryColor" });
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.raw);
      },
    };
  },
});

const baseCursor = /(?:^|\s)(?:\S*:)?cursor-(?:pointer|default|not-allowed)(?=\s|$)/;
const disabledPointerEvents = /(?:^|\s)\S*disabled\S*:pointer-events-none(?=\s|$)/;

const noCursorUtility = defineRule({
  meta: {
    messages: {
      noCursorUtility:
        "The clickable and disabled cursors come from packages/ui/src/styles/globals.css. Drop the cursor class; set only cursors with another meaning, such as resize.",
      noDisabledPointerEvents:
        "Disabled elements keep their pointer events so the not-allowed cursor shows. Guard the hover and active styles instead, e.g. not-data-disabled:hover:.",
    },
  },
  create(context) {
    const check = (node, text) => {
      if (baseCursor.test(text)) context.report({ node, messageId: "noCursorUtility" });
      if (disabledPointerEvents.test(text)) {
        context.report({ node, messageId: "noDisabledPointerEvents" });
      }
    };
    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.raw);
      },
    };
  },
});

function renderedElements(expression) {
  switch (expression.type) {
    case "JSXElement":
      return [expression];
    case "JSXExpressionContainer":
      return renderedElements(expression.expression);
    case "ConditionalExpression":
      return [
        ...renderedElements(expression.consequent),
        ...renderedElements(expression.alternate),
      ];
    case "LogicalExpression":
      return [...renderedElements(expression.left), ...renderedElements(expression.right)];
    case "ParenthesizedExpression":
      return renderedElements(expression.expression);
    default:
      return [];
  }
}

function keyAttribute(element) {
  return element.openingElement.attributes.find(
    (attribute) => attribute.type === "JSXAttribute" && attribute.name.name === "key",
  );
}

const noDuplicateSiblingKey = defineRule({
  meta: {
    messages: {
      noDuplicateSiblingKey:
        "Sibling elements share the key `{{key}}`. Give each sibling a distinct key, e.g. by prefixing it.",
    },
  },
  create(context) {
    const check = (node) => {
      const seen = new Set();
      for (const child of node.children) {
        const slotKeys = new Set();
        for (const element of renderedElements(child)) {
          const attribute = keyAttribute(element);
          if (!attribute?.value) continue;
          const key = context.sourceCode.getText(attribute.value);
          if (seen.has(key)) {
            context.report({ node: attribute, messageId: "noDuplicateSiblingKey", data: { key } });
          }
          slotKeys.add(key);
        }
        for (const key of slotKeys) seen.add(key);
      }
    };
    return { JSXElement: check, JSXFragment: check };
  },
});

const toolDirective =
  /^(?:(?:(?:oxlint|eslint)-(?:disable|enable)(?:-next-line|-line)?|@ts-(?:expect-error|ignore|nocheck|check)|@vitest-environment|@jsxImportSource|[#@]__PURE__|prettier-ignore|oxfmt-ignore|(?:istanbul|v8|c8) ignore|Stryker (?:disable|restore))(?![\w-])|@(?:type|satisfies) \{[^\n]*\}\s*$)/;

function isToolDirective(comment) {
  if (comment.type === "Line" && comment.value.startsWith("/ <reference")) return true;
  return toolDirective.test(comment.value.replace(/^\*?\s*/, ""));
}

const noComments = defineRule({
  meta: {
    messages: {
      noComments:
        "Code carries no comments. Put the reason in an ADR, GLOSSARY.md, the spec or the PR description.",
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!isToolDirective(comment)) context.report({ node: comment, messageId: "noComments" });
        }
      },
    };
  },
});

export default definePlugin({
  meta: { name: "mealcomplete" },
  rules: {
    "no-arbitrary-color": noArbitraryColor,
    "no-duplicate-sibling-key": noDuplicateSiblingKey,
    "no-comments": noComments,
    "no-cursor-utility": noCursorUtility,
  },
});
