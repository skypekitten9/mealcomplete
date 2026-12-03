export type Account =
  | { kind: "unavailable" }
  | { kind: "visitor" }
  | { kind: "choosing-username" }
  | { kind: "user"; username: string };
