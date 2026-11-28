import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Placeholder table that proves the Worker → D1 path. Holds no domain data. */
export const statusMessage = sqliteTable("status_message", {
  id: integer("id").primaryKey(),
  message: text("message").notNull(),
});
