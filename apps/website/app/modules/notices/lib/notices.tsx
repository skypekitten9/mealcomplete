import { Toaster, toast } from "@workspace/ui/components/sonner";
import { useEffect } from "react";
import type { Notice } from "./notice";

/** Sonner's Toaster, showing the page's notice once. Takes the theme from the app's theme Module. */
export function Notices({
  notice,
  theme,
}: {
  notice: Notice | null;
  theme: "light" | "dark" | "system";
}) {
  const id = notice?.id;
  const message = notice?.message;
  useEffect(() => {
    // Toasting by id dedupes the second run of an effect in development's Strict Mode.
    if (id && message) toast(message, { id });
  }, [id, message]);

  return <Toaster theme={theme} position="top-center" />;
}
