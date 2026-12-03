import { Button } from "@workspace/ui/components/button";
import type { MouseEvent } from "react";

export function CelebrateButton() {
  async function celebrate(event: MouseEvent<HTMLButtonElement>) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const { default: confetti } = await import("@hiseb/confetti");
    confetti({ position: { x: left + width / 2, y: top + height / 2 } });
  }

  return (
    <Button variant="ghost" size="icon" aria-label="Celebrate" onClick={celebrate}>
      <span aria-hidden="true">🎉</span>
    </Button>
  );
}
