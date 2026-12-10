import { SeededUserForms } from "./seeded-user-forms";

export function SeededUserPicker() {
  return (
    <section aria-labelledby="seeded-users" className="flex flex-col gap-2">
      <h2 id="seeded-users" className="text-sm font-medium">
        Sign in as a seeded User
      </h2>
      <SeededUserForms />
    </section>
  );
}
