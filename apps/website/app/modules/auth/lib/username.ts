export type UsernameCheck =
  | { ok: true; username: string }
  | { ok: false; reason: "invalid" | "reserved" };

const allowed = /^[A-Za-z0-9_.]{3,30}$/;
const reserved = new Set(["mealcomplete", "admin", "administrator", "moderator", "support"]);

export function checkUsername(input: string): UsernameCheck {
  const username = input.trim();
  if (!allowed.test(username)) return { ok: false, reason: "invalid" };
  if (reserved.has(username.toLowerCase())) return { ok: false, reason: "reserved" };
  return { ok: true, username };
}
