import "server-only";
import { query, run } from "@/lib/db/client";
import { parsePhoneSetup, type AppOpen, type OpenOutcome } from "@/lib/intent";

export const addAppOpen = (date: string, time: string, app: string, reason: string, minutes: number, outcome: OpenOutcome) =>
  run("INSERT INTO app_opens (date, time, app, reason, minutes, outcome) VALUES (?, ?, ?, ?, ?, ?)", [date, time, app, reason, minutes, outcome]);

export const appOpensInRange = (from: string, to: string) =>
  query<AppOpen>("SELECT date, app, reason, minutes, outcome FROM app_opens WHERE date >= ? AND date <= ? ORDER BY id", [from, to]);

export async function getPhoneSetup(): Promise<string[]> {
  const row = (await query<{ value: string }>("SELECT value FROM settings WHERE key = 'phone_setup'"))[0];
  return parsePhoneSetup(row?.value);
}

export const savePhoneSetup = (ids: string[]) =>
  run("INSERT INTO settings (key, value) VALUES ('phone_setup', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [JSON.stringify(ids)]);
