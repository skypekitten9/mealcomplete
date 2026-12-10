export interface SeededUser {
  email: string;
  username: string | null;
  isAdmin: boolean;
  description: string;
}

export const seededUsers = [
  {
    email: "admin@example.com",
    username: "Ada_Admin",
    isAdmin: true,
    description: "An Admin",
  },
  {
    email: "cook@example.com",
    username: "Cora_Cook",
    isAdmin: false,
    description: "Has private and public Meals",
  },
  {
    email: "newcomer@example.com",
    username: "Nina_Newcomer",
    isAdmin: false,
    description: "Has no Meals yet",
  },
  {
    email: "first-visit@example.com",
    username: null,
    isAdmin: false,
    description: "Has never signed in, so picks a Username",
  },
] as const satisfies readonly SeededUser[];

export type SeededEmail = (typeof seededUsers)[number]["email"];
