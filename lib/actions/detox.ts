"use server";
import { revalidatePath } from "next/cache";
import { addDays, isDate, isTime, nowTime, today } from "@/lib/date";
import {
  RULE_IDS, URGE_TRIGGERS, challengeScore, habitsFromRules, isJournalKind, normalizeDetoxConfig, type DetoxConfig,
} from "@/lib/detox";
import { createCategory, listCategories } from "@/lib/repo/categories";
import * as repo from "@/lib/repo/detox";
import { createHabit, listHabits } from "@/lib/repo/habits";
import { isAuthenticated } from "@/lib/server/auth";
import { syncDetoxReminders } from "@/lib/server/detoxReminders";
import { syncReminders } from "@/lib/server/reminders";
import { fail, type ActionResult } from "./result";

async function guard() {
  if (!(await isAuthenticated())) throw new Error("Sessão expirada. Entre novamente.");
}
const refresh = () => revalidatePath("/", "layout");

const scale = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

/** Salva rotina (acordar, dormir, café), regras ativas e o motivo pessoal. */
export async function saveDetoxSettings(patch: Partial<Pick<DetoxConfig, "wake" | "sleep" | "coffee" | "rules" | "why" | "length" | "reminders" | "lowDay">>): Promise<ActionResult> {
  try {
    await guard();
    const cfg = await repo.getDetoxConfig();
    if (patch.wake !== undefined && !isTime(patch.wake)) throw new Error("Horário de acordar inválido.");
    if (patch.sleep !== undefined && !isTime(patch.sleep)) throw new Error("Horário de dormir inválido.");
    if (patch.coffee !== undefined && !isTime(patch.coffee)) throw new Error("Horário do café inválido.");
    if (patch.rules !== undefined && !patch.rules.some((r) => RULE_IDS.includes(r))) throw new Error("Escolha ao menos uma regra.");
    if (patch.lowDay != null && !(Number.isInteger(patch.lowDay) && patch.lowDay >= 0 && patch.lowDay <= 6)) throw new Error("Dia da semana inválido.");
    const next = normalizeDetoxConfig({ ...cfg, ...patch });
    let warning: string | null = null;
    const timesChanged = next.wake !== cfg.wake || next.sleep !== cfg.sleep || next.coffee !== cfg.coffee;
    if (next.reminders !== cfg.reminders || (next.reminders && timesChanged)) {
      warning = await syncDetoxReminders(next);
    }
    await repo.saveDetoxConfig(next);
    refresh();
    return { ok: true, ...(warning ? { warning } : {}) };
  } catch (e) {
    return fail(e);
  }
}

/** Começa um desafio novo hoje (ou amanhã). Um desafio em andamento é substituído. */
export async function startChallenge(when: "today" | "tomorrow", length = 7): Promise<ActionResult> {
  try {
    await guard();
    const cfg = await repo.getDetoxConfig();
    const t = today();
    await repo.saveDetoxConfig(normalizeDetoxConfig({ ...cfg, start: when === "today" ? t : addDays(t, 1), length }));
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Encerra o desafio atual e guarda o resultado no histórico. */
export async function endChallenge(): Promise<ActionResult> {
  try {
    await guard();
    const cfg = await repo.getDetoxConfig();
    if (cfg.start) {
      const t = today();
      if (cfg.start <= t) {
        const end = addDays(cfg.start, cfg.length - 1) < t ? addDays(cfg.start, cfg.length - 1) : t;
        const checks = await repo.checksInRange(cfg.start, end);
        const { ratio } = challengeScore(checks, cfg.start, cfg.length, cfg.rules, t);
        cfg.history.push({ start: cfg.start, end, score: Math.round(ratio * 100) });
      }
      cfg.start = null;
      await repo.saveDetoxConfig(cfg);
    }
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setRuleDone(date: string, rule: string, done: boolean): Promise<ActionResult> {
  try {
    await guard();
    if (!isDate(date) || date > today()) throw new Error("Data inválida.");
    if (!RULE_IDS.includes(rule)) throw new Error("Regra desconhecida.");
    await repo.setCheck(date, rule, done);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function saveCheckin(raw: {
  date: string; energy?: unknown; anxiety?: unknown; focus?: unknown; sleep?: unknown; screen_min?: unknown; note?: unknown;
}): Promise<ActionResult> {
  try {
    await guard();
    if (!isDate(raw.date) || raw.date > today()) throw new Error("Data inválida.");
    const screen = raw.screen_min === "" || raw.screen_min == null ? null : Math.round(Number(raw.screen_min));
    if (screen != null && (!Number.isFinite(screen) || screen < 0 || screen > 1440)) throw new Error("Tempo de tela inválido (0 a 1440 min).");
    await repo.upsertCheckin({
      date: raw.date,
      energy: scale(raw.energy),
      anxiety: scale(raw.anxiety),
      focus: scale(raw.focus),
      sleep: scale(raw.sleep),
      screen_min: screen,
      note: typeof raw.note === "string" ? raw.note.trim().slice(0, 500) : "",
    });
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function saveJournal(kind: string, text: string, minutes: number): Promise<ActionResult> {
  try {
    await guard();
    if (!isJournalKind(kind)) throw new Error("Tipo de escrita inválido.");
    const body = String(text ?? "").trim().slice(0, 20000);
    if (!body) throw new Error("Escreva alguma coisa antes de salvar.");
    await repo.addJournal(today(), kind, body, Math.max(0, Math.min(600, Math.round(Number(minutes) || 0))));
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function removeJournal(id: number): Promise<ActionResult> {
  try {
    await guard();
    await repo.deleteJournal(Number(id));
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function logFocus(minutes: number, label: string, distractions: number, completed: boolean): Promise<ActionResult> {
  try {
    await guard();
    const m = Math.round(Number(minutes) * 10) / 10;
    if (!Number.isFinite(m) || m < 1 || m > 600) throw new Error("Sessão curta demais para registrar.");
    await repo.addFocus(today(), m, String(label ?? "").trim().slice(0, 80), Math.max(0, Math.min(999, Math.round(Number(distractions) || 0))), !!completed);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function logUrge(cause: string, outcome: "venceu" | "cedeu"): Promise<ActionResult> {
  try {
    await guard();
    if (outcome !== "venceu" && outcome !== "cedeu") throw new Error("Resultado inválido.");
    const c = (URGE_TRIGGERS as readonly string[]).includes(cause) ? cause : "";
    await repo.addUrge(today(), nowTime(), c, outcome);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/**
 * Transforma as regras ativas em hábitos (categoria "Detox"), para manter depois dos 7 dias.
 * Não duplica hábitos com o mesmo nome.
 */
export async function createHabitsFromRules(rules?: string[]): Promise<ActionResult<{ created: number }>> {
  try {
    await guard();
    const cfg = await repo.getDetoxConfig();
    const chosen = rules?.length ? rules.filter((r) => RULE_IDS.includes(r)) : cfg.rules;
    let cats = await listCategories();
    let cat = cats.find((c) => c.name === "Detox");
    if (!cat) {
      await createCategory({ name: "Detox", color: "#8b5cf6", icon: "Brain" });
      cats = await listCategories();
      cat = cats.find((c) => c.name === "Detox");
    }
    const existing = new Set((await listHabits()).map((h) => h.name.toLowerCase()));
    const t = today();
    let created = 0;
    let warning: string | null = null;
    for (const h of habitsFromRules({ ...cfg, rules: chosen })) {
      if (existing.has(h.name.toLowerCase())) continue;
      const id = await createHabit({
        name: h.name,
        description: "Criado a partir do desafio de detox mental.",
        category_id: cat?.id ?? null,
        type: h.type,
        target: h.target ?? null,
        unit: h.unit ?? null,
        step: h.step ?? null,
        days: "0123456",
        time: h.time,
        reminder: h.reminder && !!h.time,
        start_date: t,
      });
      created++;
      if (h.reminder) warning = (await syncReminders("habit", id)) ?? warning;
    }
    refresh();
    return { ok: true, created, ...(warning ? { warning } : {}) };
  } catch (e) {
    return fail(e);
  }
}
