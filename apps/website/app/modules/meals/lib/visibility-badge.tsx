import { Badge } from "@workspace/ui/components/badge";
import { GlobeIcon, LockIcon } from "lucide-react";
import type { Visibility } from "./meal-form";

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  return visibility === "private" ? (
    <Badge variant="secondary">
      <LockIcon data-icon="inline-start" />
      Private
    </Badge>
  ) : (
    <Badge variant="outline">
      <GlobeIcon data-icon="inline-start" />
      Public
    </Badge>
  );
}
