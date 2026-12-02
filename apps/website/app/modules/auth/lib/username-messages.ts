export type UsernameRejection = "invalid" | "reserved" | "taken";

export const usernameRejectionMessages: Record<UsernameRejection, string> = {
  invalid: "Use 3 to 30 letters, digits, _ or .",
  reserved: "That Username is reserved.",
  taken: "That Username is taken.",
};
