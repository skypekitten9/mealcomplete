import { sql } from "drizzle-orm";
import { data, redirect, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { user as userTable } from "~/db/schema";
import { formText } from "./form-text";
import { returnPathFrom, withReturnPath } from "./return-path";
import { authState } from "./session.server";
import { checkUsername } from "./username";
import type { UsernameRejection } from "./username-messages";

type Context = Readonly<RouterContextProvider>;

/** The signed-in user id of someone who still has to pick a Username. */
function pendingUserId(context: Context, request: Request) {
  const { userId, user, path } = authState(context);
  if (!userId) throw redirect(withReturnPath("/sign-in", path));
  if (user) throw redirect(returnPathFrom(request));
  return userId;
}

export function usernameStep(context: Context, request: Request) {
  pendingUserId(context, request);
  return null;
}

export async function chooseUsername(context: Context, request: Request) {
  const id = pendingUserId(context, request);
  const typed = formText(await request.formData(), "username");
  const check = checkUsername(typed);
  if (!check.ok) return rejected(check.reason, typed);

  const db = getDb(context);
  const taken = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(sql`lower(${userTable.username}) = lower(${check.username})`)
    .get();
  if (taken) return rejected("taken", typed);

  // The unique index still guards against two Users picking the same name at the same moment.
  try {
    await db.insert(userTable).values({ id, username: check.username });
  } catch (error) {
    if (String(error).includes("UNIQUE")) return rejected("taken", typed);
    throw error;
  }
  return redirect(returnPathFrom(request));
}

function rejected(reason: UsernameRejection, username: string) {
  return data({ reason, username }, { status: 400 });
}
