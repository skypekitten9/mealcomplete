// PROTOTYPE — renders one of the Settings variants; the old AuthPage card is gone.
import { PrototypeSettings, type SettingsProps } from "./settings-page.prototype";

export function SettingsPage(props: SettingsProps) {
  return <PrototypeSettings {...props} />;
}
