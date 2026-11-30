import { afterEach, beforeEach, vi, type MockInstance } from "vite-plus/test";

let allowed = false;
let spies: MockInstance[] = [];

/** Lets the current test call `console.error` and `console.warn`, for a test that expects one. */
export function allowConsoleMessages() {
  allowed = true;
}

/** Fills in the `%s` placeholders React's warnings use. */
function format([message, ...rest]: unknown[]) {
  const text = String(message).replace(/%[sdio]/g, () => String(rest.shift()));
  return [text, ...rest.map(String)].join(" ");
}

/** Fails any test that calls `console.error` or `console.warn`, such as React's key warnings. */
export function installConsoleGuard() {
  beforeEach(() => {
    allowed = false;
    // Spies call through, so the message still shows in the output.
    spies = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
  });

  afterEach(() => {
    const messages = spies.flatMap((spy) => spy.mock.calls.map(format));
    for (const spy of spies) spy.mockRestore();
    if (messages.length > 0 && !allowed) {
      throw new Error(
        `The test logged ${messages.length} console error(s) or warning(s). Call allowConsoleMessages() if it expects them.\n\n${messages.join("\n\n")}`,
      );
    }
  });
}
