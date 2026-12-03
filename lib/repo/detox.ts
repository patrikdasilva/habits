import "server-only";
import { addDays } from "@/lib/date";
import { query, run } from "@/lib/db/client";
import { lowDayItems } from "@/lib/repo/lowday";
import { parseDetoxConfig, type DetoxConfig, type JournalKind } from "@/lib/detox";

export async function getDetoxConfig(): Promise<DetoxConfig> {
  const row = (await query<{ value: string }>("SELECT value FROM settings WHERE key = 'detox'"))[0];
  return parseDetoxConfig(row?.value);
}

export async function saveDetoxConfig(cfg: DetoxConfig) {
  await run(
    "INSERT INTO settings (key, value) VALUES ('detox', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [JSON.stringify(cfg)],
  );
}

/* Regras cumpridas */
export const checksInRange = (from: string, to: string) =>
  query<{ date: string; rule: string }>("SELECT date, rule FROM detox_checks WHERE date >= ? AND date <= ? ORDER BY date", [from, to]);

export async function setCheck(date: string, rule: string, done: boolean) {
  if (done) await run("INSERT OR IGNORE INTO detox_checks (date, rule) VALUES (?, ?)", [date, rule]);
  else await run("DELETE FROM detox_checks WHERE date = ? AND rule = ?", [date, rule]);
}

/* Check-in diário */
export interface Checkin {
  date: string;
  energy: number | null;
  anxiety: number | null;
  focus: number | null;
  sleep: number | null;
  screen_min: number | null;
  note: string;
}

export const checkinsInRange = (from: string, to: string) =>
  query<Checkin>("SELECT date, energy, anxiety, focus, sleep, screen_min, note FROM detox_checkins WHERE date >= ? AND date <= ? ORDER BY date", [from, to]);

export async function upsertCheckin(c: Checkin) {
  await run(
    `INSERT INTO detox_checkins (date, energy, anxiety, focus, sleep, screen_min, note, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(date) DO UPDATE SET energy = excluded.energy, anxiety = excluded.anxiety, focus = excluded.focus,
       sleep = excluded.sleep, screen_min = excluded.screen_min, note = excluded.note, updated_at = excluded.updated_at`,
    [c.date, c.energy, c.anxiety, c.focus, c.sleep, c.screen_min, c.note],
  );
}

/* Escrita */
export interface JournalEntry {
  id: number;
  date: string;
  kind: JournalKind;
  text: string;
  minutes: number;
  created_at: string;
}

export const listJournal = (limit = 100) =>
  query<JournalEntry>("SELECT id, date, kind, text, minutes, created_at FROM journal_entries ORDER BY date DESC, id DESC LIMIT ?", [limit]);

export const journalCountsInRange = (from: string, to: string) =>
  query<{ date: string; n: number; minutes: number }>(
    "SELECT date, COUNT(*) AS n, SUM(minutes) AS minutes FROM journal_entries WHERE date >= ? AND date <= ? GROUP BY date",
    [from, to],
  );

export const addJournal = (date: string, kind: JournalKind, text: string, minutes: number) =>
  run("INSERT INTO journal_entries (date, kind, text, minutes) VALUES (?, ?, ?, ?)", [date, kind, text, minutes]);

export const deleteJournal = (id: number) => run("DELETE FROM journal_entries WHERE id = ?", [id]);

/* Sessões de foco */
export interface FocusSession {
  id: number;
  date: string;
  minutes: number;
  label: string;
  distractions: number;
  completed: number;
}

export const focusInRange = (from: string, to: string) =>
  query<FocusSession>("SELECT id, date, minutes, label, distractions, completed FROM focus_sessions WHERE date >= ? AND date <= ? ORDER BY id", [from, to]);

export const addFocus = (date: string, minutes: number, label: string, distractions: number, completed: boolean) =>
  run("INSERT INTO focus_sessions (date, minutes, label, distractions, completed) VALUES (?, ?, ?, ?, ?)", [
    date,
    minutes,
    label,
    distractions,
    completed ? 1 : 0,
  ]);

/* Vontades (SOS) */
export interface Urge {
  id: number;
  date: string;
  time: string;
  cause: string;
  outcome: "venceu" | "cedeu";
}

export const urgesInRange = (from: string, to: string) =>
  query<Urge>("SELECT id, date, time, cause, outcome FROM urges WHERE date >= ? AND date <= ? ORDER BY id", [from, to]);

export const addUrge = (date: string, time: string, cause: string, outcome: Urge["outcome"]) =>
  run("INSERT INTO urges (date, time, cause, outcome) VALUES (?, ?, ?, ?)", [date, time, cause, outcome]);

/** Tudo que a tela Foco precisa, numa leva. */
export async function detoxOverview(today: string) {
  const cfg = await getDetoxConfig();
  const base = addDays(today, -13);
  const from = cfg.start && cfg.start < base ? cfg.start : base; // cobre o desafio inteiro
  const [lowDone, checks, streakChecks, checkins, focus, urges, journal] = await Promise.all([
    lowDayItems(today),
    checksInRange(from, today),
    checksInRange(addDays(today, -120), today),
    checkinsInRange(from, today),
    focusInRange(from, today),
    urgesInRange(from, today),
    journalCountsInRange(from, today),
  ]);
  return { cfg, lowDone, checks, streakChecks, checkins, focus, urges, journal, from: base };
}
