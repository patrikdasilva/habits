"use server";
import { revalidatePath } from "next/cache";
import { isDate, today } from "@/lib/date";
import { LOW_DAY_ITEMS } from "@/lib/detox";
import { setLowDayItem } from "@/lib/repo/lowday";
import { isAuthenticated } from "@/lib/server/auth";
import { fail, type ActionResult } from "./result";

export async function setLowDayDone(date: string, item: string, done: boolean): Promise<ActionResult> {
  try {
    if (!(await isAuthenticated())) throw new Error("Sessão expirada. Entre novamente.");
    if (!isDate(date) || date > today()) throw new Error("Data inválida.");
    if (!LOW_DAY_ITEMS.some((i) => i.id === item)) throw new Error("Item desconhecido.");
    await setLowDayItem(date, item, done);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
