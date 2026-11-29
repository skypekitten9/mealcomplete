import { formatGreeting } from "./lib/impl";

export function greet(name: string) {
  return formatGreeting(name.trim() || "friend");
}
