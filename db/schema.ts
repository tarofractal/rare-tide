import { integer, sqliteTable, text, index } from "drizzle-orm/sqlite-core";
export const rooms = sqliteTable("rooms", {
 code:text("code").primaryKey(), rev:integer("rev").notNull(), body:text("body").notNull(), expires:integer("expires").notNull()
}, t=>[index("room_expiry").on(t.expires)]);
export const runs = sqliteTable("runs", {
 id:text("id").primaryKey(), day:text("day").notNull(), score:integer("score").notNull()
}, t=>[index("day_scores").on(t.day,t.score)]);
