import type { Creator } from "./creator";

export function ByLine({ creator }: { creator: Creator }) {
  return (
    <span className="text-xs text-muted-foreground">
      {creator.kind === "you" ? (
        <>
          by <strong className="font-medium text-foreground">you</strong>
        </>
      ) : (
        `by ${creator.kind === "built-in" ? "Mealcomplete" : creator.username}`
      )}
    </span>
  );
}
