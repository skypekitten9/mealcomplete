import "~/app.css";
import { afterEach, beforeEach } from "vite-plus/test";
import { failOnConsoleMessages, watchConsole } from "./console-guard";
import { unmountPages } from "./render-page";

beforeEach(watchConsole);

afterEach(() => {
  unmountPages();
  failOnConsoleMessages();
});
