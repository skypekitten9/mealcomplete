import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { LeafIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

export function AuthPage({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <Link to="/" className="flex items-center gap-2 text-brand">
            <LeafIcon className="size-5" />
            <span className="text-sm font-medium">Mealcomplete</span>
          </Link>
          <CardTitle className="font-heading text-2xl">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </main>
  );
}
