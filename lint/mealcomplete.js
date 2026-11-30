import { definePlugin, defineRule } from "vite-plus/lint/plugins";

// Matches a Tailwind arbitrary colour value such as `text-[oklch(0.7_0.13_166)]` or `bg-[#fff]`.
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

// The elements an expression can render in a child's place, looking through `?:`, `&&`, `||`, `??`.
function renderedElements(expression) {
  switch (expression.type) {
    case "JSXElement":
      return [expression];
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

// `react/jsx-key` only compares keys of elements in an array, so siblings written out in JSX slip past it.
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
        const elements =
          child.type === "JSXExpressionContainer"
            ? renderedElements(child.expression)
            : renderedElements(child);
        // The branches of one conditional fill the same slot, so they may share a key with each other.
        const slotKeys = new Map();
        for (const element of elements) {
          const attribute = keyAttribute(element);
          if (!attribute?.value) continue;
          const key = context.sourceCode.getText(attribute.value);
          if (seen.has(key)) {
            context.report({ node: attribute, messageId: "noDuplicateSiblingKey", data: { key } });
          }
          slotKeys.set(key, attribute);
        }
        for (const key of slotKeys.keys()) seen.add(key);
      }
    };
    return { JSXElement: check, JSXFragment: check };
  },
});

export default definePlugin({
  meta: { name: "mealcomplete" },
  rules: {
    "no-arbitrary-color": noArbitraryColor,
    "no-duplicate-sibling-key": noDuplicateSiblingKey,
  },
});
