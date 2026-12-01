import { and, eq, ne, sql } from "drizzle-orm";
import { data, redirect, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { user as userTable } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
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

/**
 * Picks the Username on the Username step, or changes it for a User who has one (from settings,
 * where they stay). The same rules apply to both.
 */
export async function chooseUsername(context: Context, request: Request) {
  const { user } = authState(context);
  const id = user ? user.id : pendingUserId(context, request);
  const typed = formText(await request.formData(), "username");
  const check = checkUsername(typed);
  if (!check.ok) return rejected(check.reason, typed);

  const db = getDb(context);
  // A User may change only the capitals of their own Username.
  const taken = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(and(sql`lower(${userTable.username}) = lower(${check.username})`, ne(userTable.id, id)))
    .get();
  if (taken) return rejected("taken", typed);

  // The unique index still guards against two Users picking the same name at the same moment.
  try {
    if (user) {
      await db.update(userTable).set({ username: check.username }).where(eq(userTable.id, id));
    } else {
      await db.insert(userTable).values({ id, username: check.username });
    }
  } catch (error) {
    if (String(error).includes("UNIQUE")) return rejected("taken", typed);
    throw error;
  }
  if (user) return redirectWithNotice("/settings", "Username changed.");
  return redirect(returnPathFrom(request));
}

function rejected(reason: UsernameRejection, username: string) {
  return data({ reason, username }, { status: 400 });
}
