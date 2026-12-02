import { eq } from "drizzle-orm";
import { data, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { user as userTable } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import type { DeletionRefusal } from "./deletion-refusal";
import { formText } from "./form-text";
import { authState, requireUser } from "./session.server";

export async function deleteAccount(context: Readonly<RouterContextProvider>, request: Request) {
  const user = requireUser(context);
  const { implementation } = authState(context);
  if (!implementation) throw new Response("Not Found", { status: 404 });

  const confirmation = formText(await request.formData(), "confirmation");
  if (confirmation.trim().toLowerCase() !== user.username.toLowerCase()) {
    return refused("mismatch", 400);
  }

  // The identity provider goes first: if it fails, nothing has been deleted and the User can retry.
  // If D1 fails after it succeeded, an Admin cleans up the row by hand (an accepted risk).
  try {
    await implementation.deleteUser(user.id);
  } catch (error) {
    console.error("Deleting the user from the identity provider failed", error);
    return refused("failed", 502);
  }

  // The Meals, and their Ingredients and Steps, go with the row through ON DELETE CASCADE.
  const db = getDb(context);
  await db.batch([db.delete(userTable).where(eq(userTable.id, user.id))]);

  const response = await redirectWithNotice("/", "Your account was deleted.");
  for (const cookie of (await implementation.endSession(request)).getSetCookie()) {
    response.headers.append("Set-Cookie", cookie);
  }
  return response;
}

function refused(deletion: DeletionRefusal, status: number) {
  return data({ deletion }, { status });
}
