import "server-only";
import { query, run } from "@/lib/db/client";

/* Menu de alternativas ao celular (settings.detox_menu) */
export const DEFAULT_MENU = [
  "Ler uma página",
  "Alongar 2 minutos",
  "Ligar ou mandar áudio para alguém querido",
  "Caminhar 5 minutos",
  "Arrumar uma gaveta",
  "Desenhar ou rabiscar",
  "Tocar um instrumento / cantar",
  "Regar as plantas",
  "Orar ou agradecer por 3 coisas",
  "Fazer 10 agachamentos",
];
export const MENU_MAX_ITEMS = 30;
export const MENU_MAX_LEN = 60;

export function cleanMenu(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const v of list) {
    if (typeof v !== "string") continue;
    const t = v.trim().replace(/\s+/g, " ").slice(0, MENU_MAX_LEN);
    if (t && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t);
    if (out.length >= MENU_MAX_ITEMS) break;
  }
  return out;
}

/** Lê o menu; se nunca foi salvo (ou ficou vazio), semeia os padrões. */
export async function getMenu(): Promise<string[]> {
  const row = (await query<{ value: string }>("SELECT value FROM settings WHERE key = 'detox_menu'"))[0];
  let list: string[] = [];
  try {
    list = cleanMenu(row ? JSON.parse(row.value) : []);
  } catch {
    list = [];
  }
  if (list.length) return list;
  await saveMenu(DEFAULT_MENU);
  return [...DEFAULT_MENU];
}

export async function saveMenu(list: string[]) {
  await run(
    "INSERT INTO settings (key, value) VALUES ('detox_menu', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [JSON.stringify(list)],
  );
}

/* Prioridades do dia */
export interface Priority {
  pos: number;
  text: string;
  done: number;
}

export const prioritiesForDate = (date: string) =>
  query<Priority>("SELECT pos, text, done FROM priorities WHERE date = ? ORDER BY pos", [date]);

export async function upsertPriority(date: string, pos: number, text: string) {
  if (!text) {
    await run("DELETE FROM priorities WHERE date = ? AND pos = ?", [date, pos]);
    return;
  }
  await run(
    `INSERT INTO priorities (date, pos, text, done) VALUES (?, ?, ?, 0)
     ON CONFLICT(date, pos) DO UPDATE SET text = excluded.text, done = CASE WHEN priorities.text = excluded.text THEN priorities.done ELSE 0 END`,
    [date, pos, text],
  );
}

export const setPriorityDone = (date: string, pos: number, done: boolean) =>
  run("UPDATE priorities SET done = ? WHERE date = ? AND pos = ?", [done ? 1 : 0, date, pos]);
