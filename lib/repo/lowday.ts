import "server-only";
import { query, run } from "@/lib/db/client";

export const lowDayItems = async (date: string) =>
  (await query<{ item: string }>("SELECT item FROM lowday_checks WHERE date = ?", [date])).map((r) => r.item);

export async function setLowDayItem(date: string, item: string, done: boolean) {
  if (done) await run("INSERT OR IGNORE INTO lowday_checks (date, item) VALUES (?, ?)", [date, item]);
  else await run("DELETE FROM lowday_checks WHERE date = ? AND item = ?", [date, item]);
}
