import { Button } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from "lucide-react";
import { useFetcher } from "react-router";
import { isTheme, themes, type Theme } from "../theme";
import { themeFetcherKey, useTheme } from "../use-theme";

const options: Record<Theme, { label: string; Icon: LucideIcon }> = {
  light: { label: "Light", Icon: SunIcon },
  dark: { label: "Dark", Icon: MoonIcon },
  system: { label: "System", Icon: MonitorIcon },
};

/** Lets the visitor choose light, dark or system, and saves the choice in the `theme` cookie. */
export function ThemeToggle() {
  const theme = useTheme();
  const fetcher = useFetcher({ key: themeFetcherKey });

  function submitTheme(value: unknown) {
    if (!isTheme(value)) return;
    void fetcher.submit({ theme: value }, { method: "post", action: "/theme" });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label={`Theme: ${options[theme].label}`} />
        }
      >
        <SunIcon className="dark:hidden" />
        <MoonIcon className="hidden dark:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={theme} onValueChange={submitTheme}>
          {themes.map((value) => {
            const { label, Icon } = options[value];
            return (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon />
                {label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
