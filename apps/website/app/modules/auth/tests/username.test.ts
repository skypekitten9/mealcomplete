import { describe, expect, it } from "vite-plus/test";
import { checkUsername } from "../index";

describe("checkUsername", () => {
  it("accepts letters, digits, underscores and dots, keeping the capitals", () => {
    expect(checkUsername("Anna_B.99")).toEqual({ ok: true, username: "Anna_B.99" });
  });

  it("trims surrounding whitespace", () => {
    expect(checkUsername("  anna  ")).toEqual({ ok: true, username: "anna" });
  });

  it("accepts 3 and 30 characters", () => {
    expect(checkUsername("abc")).toEqual({ ok: true, username: "abc" });
    expect(checkUsername("a".repeat(30))).toEqual({ ok: true, username: "a".repeat(30) });
  });

  it("refuses fewer than 3 or more than 30 characters", () => {
    expect(checkUsername("ab")).toEqual({ ok: false, reason: "invalid" });
    expect(checkUsername("  ab  ")).toEqual({ ok: false, reason: "invalid" });
    expect(checkUsername("a".repeat(31))).toEqual({ ok: false, reason: "invalid" });
  });

  it("refuses other characters", () => {
    for (const name of ["anna b", "anna-b", "anna@b", "änna", "anna!"]) {
      expect(checkUsername(name)).toEqual({ ok: false, reason: "invalid" });
    }
  });

  it("refuses reserved names in any capitals", () => {
    for (const name of ["mealcomplete", "Admin", "ADMINISTRATOR", "Moderator", "support"]) {
      expect(checkUsername(name)).toEqual({ ok: false, reason: "reserved" });
    }
  });

  it("accepts names that only contain a reserved name", () => {
    expect(checkUsername("admin2")).toEqual({ ok: true, username: "admin2" });
  });
});
