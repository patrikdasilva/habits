"use server";
import { revalidatePath } from "next/cache";
import { isDate, today } from "@/lib/date";
import * as repo from "@/lib/repo/focus-extra";
import { isAuthenticated } from "@/lib/server/auth";
import { fail, type ActionResult } from "./result";

async function guard() {
  if (!(await isAuthenticated())) throw new Error("Sessão expirada. Entre novamente.");
}
const refresh = () => revalidatePath("/foco");

/** Salva o menu de alternativas (máx. 30 itens de até 60 caracteres). */
export async function saveMenu(list: string[]): Promise<ActionResult<{ menu: string[] }>> {
  try {
    await guard();
    if (!Array.isArray(list)) throw new Error("Lista inválida.");
    const menu = repo.cleanMenu(list);
    if (!menu.length) throw new Error("Deixe ao menos uma alternativa no menu.");
    await repo.saveMenu(menu);
    refresh();
    return { ok: true, menu };
  } catch (e) {
    return fail(e);
  }
}

export async function savePriority(date: string, pos: number, text: string): Promise<ActionResult> {
  try {
    await guard();
    if (!isDate(date) || date > today()) throw new Error("Data inválida.");
    if (!Number.isInteger(pos) || pos < 0 || pos > 2) throw new Error("Posição inválida.");
    await repo.upsertPriority(date, pos, String(text ?? "").trim().replace(/\s+/g, " ").slice(0, 120));
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setPriorityDone(date: string, pos: number, done: boolean): Promise<ActionResult> {
  try {
    await guard();
    if (!isDate(date) || date > today()) throw new Error("Data inválida.");
    if (!Number.isInteger(pos) || pos < 0 || pos > 2) throw new Error("Posição inválida.");
    await repo.setPriorityDone(date, pos, !!done);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
