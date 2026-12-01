/** What the header shows. "unavailable" means no sign-in is configured. */
export type Account =
  | { kind: "unavailable" }
  | { kind: "visitor" }
  | { kind: "choosing-username" }
  | { kind: "user"; username: string };
