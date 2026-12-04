"use server";
import { revalidatePath } from "next/cache";
import { today } from "@/lib/date";
import { parseHabitPack } from "@/lib/import";
import { createCategory, listCategories } from "@/lib/repo/categories";
import { createHabit, listHabits } from "@/lib/repo/habits";
import { isAuthenticated } from "@/lib/server/auth";
import { syncReminders } from "@/lib/server/reminders";
import { fail, type ActionResult } from "./result";

const key = (s: string) => s.trim().toLocaleLowerCase("pt-BR");

/** Cria as categorias e os hábitos que ainda não existem (compara pelo nome). */
export async function importHabits(text: string): Promise<ActionResult<{ created: number; skipped: number }>> {
  try {
    if (!(await isAuthenticated())) throw new Error("Sessão expirada. Entre novamente.");
    if (typeof text !== "string" || text.length > 200_000) throw new Error("Arquivo grande demais.");
    const pack = parseHabitPack(text, today());
    const have = new Set((await listCategories()).map((c) => key(c.name)));
    for (const c of pack.categories) if (!have.has(key(c.name))) await createCategory(c);
    const ids = new Map((await listCategories()).map((c) => [key(c.name), c.id]));
    const existing = new Set([...(await listHabits()), ...(await listHabits(true))].map((h) => key(h.name)));
    let created = 0;
    let skipped = 0;
    let warning: string | null = null;
    for (const h of pack.habits) {
      if (existing.has(key(h.input.name))) {
        skipped++;
        continue;
      }
      const id = await createHabit({ ...h.input, category_id: ids.get(key(h.category)) ?? null });
      existing.add(key(h.input.name));
      created++;
      warning = (await syncReminders("habit", id)) ?? warning;
    }
    revalidatePath("/", "layout");
    return { ok: true, created, skipped, ...(warning ? { warning } : {}) };
  } catch (e) {
    return fail(e);
  }
}
