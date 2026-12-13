// PROTOTYPE — the home card is gone; / redirects to the Meals list.
import { redirect } from "react-router";

export function loader() {
  return redirect("/meals");
}
