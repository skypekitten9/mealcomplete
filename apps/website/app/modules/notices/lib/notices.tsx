import { Toaster, toast } from "@workspace/ui/components/sonner";
import { useEffect } from "react";
import type { Notice } from "./notice";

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
    if (id && message) toast(message, { id });
  }, [id, message]);

  return <Toaster theme={theme} position="top-center" />;
}
