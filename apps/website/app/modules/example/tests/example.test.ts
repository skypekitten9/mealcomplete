import { describe, expect, it } from "vite-plus/test";
import { greet } from "../index";

describe("greet", () => {
  it("greets someone by name", () => {
    expect(greet("Ada")).toBe("Hello, Ada!");
  });

  it("falls back to a friendly default for a blank name", () => {
    expect(greet("  ")).toBe("Hello, friend!");
  });
});
