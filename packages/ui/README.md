# @workspace/ui

Mealcomplete's shared shadcn/ui component library, built on Base UI.

The package exports its TypeScript and CSS source directly; there is no build step. Apps compile it with their own Vite and Tailwind setup, so it can't be published to npm as-is.

```ts
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import "@workspace/ui/globals.css";
```

Add components by running the shadcn CLI from an app, for example from `apps/website`:

```sh
pnpm dlx shadcn@latest add dialog
```

The app's `components.json` points the `ui` alias at this package, so the files land in `src/components`.
