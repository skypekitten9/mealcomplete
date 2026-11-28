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

export default definePlugin({
  meta: { name: "mealcomplete" },
  rules: { "no-arbitrary-color": noArbitraryColor },
});
