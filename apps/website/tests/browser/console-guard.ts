import { vi, type MockInstance } from "vite-plus/test";

let allowed = false;
let spies: MockInstance[] = [];

export function allowConsoleMessages() {
  allowed = true;
}

export function watchConsole() {
  allowed = false;
  // Spies call through, so the message still shows in the output.
  spies = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
}

/** React's warnings use printf-style `%s` placeholders. */
function fillPlaceholders([message, ...rest]: unknown[]) {
  const text = String(message).replace(/%[sdio]/g, () => String(rest.shift()));
  return [text, ...rest.map(String)].join(" ");
}

export function failOnConsoleMessages() {
  const messages = spies.flatMap((spy) => spy.mock.calls.map(fillPlaceholders));
  for (const spy of spies) spy.mockRestore();
  if (messages.length > 0 && !allowed) {
    throw new Error(
      `The test logged ${messages.length} console error(s) or warning(s). Call allowConsoleMessages() if it expects them.\n\n${messages.join("\n\n")}`,
    );
  }
}
