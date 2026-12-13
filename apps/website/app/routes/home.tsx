import { redirect } from "react-router";

export function loader() {
  return redirect("/meals", 302);
}
