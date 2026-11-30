// The app's styles, so a test clicks what a user sees: an unstyled checkbox has no size.
import "~/app.css";
import { afterEach, beforeEach } from "vite-plus/test";
import { failOnConsoleMessages, watchConsole } from "./console-guard";
import { unmountPages } from "./render-page";

beforeEach(watchConsole);

afterEach(() => {
  // Unmount first, so a warning React logs while unmounting fails the test too.
  unmountPages();
  failOnConsoleMessages();
});
