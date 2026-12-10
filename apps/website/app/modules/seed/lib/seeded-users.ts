export interface SeededUser {
  email: string;
  username: string | null;
  isAdmin: boolean;
  description: string;
}

export const seededUsers: SeededUser[] = [
  {
    email: "admin@example.com",
    username: "Ada",
    isAdmin: true,
    description: "An Admin",
  },
  {
    email: "cook@example.com",
    username: "Cora",
    isAdmin: false,
    description: "Has private and public Meals",
  },
  {
    email: "newcomer@example.com",
    username: "Nina",
    isAdmin: false,
    description: "Has no Meals yet",
  },
  {
    email: "first-visit@example.com",
    username: null,
    isAdmin: false,
    description: "Has never signed in, so picks a Username",
  },
];
