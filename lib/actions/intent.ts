"use server";
import { revalidatePath } from "next/cache";
import { nowTime, today } from "@/lib/date";
import { PHONE_STEP_IDS, isOpenOutcome, isOpenReason, normalizeApp } from "@/lib/intent";
import * as repo from "@/lib/repo/intent";
import { isAuthenticated } from "@/lib/server/auth";
import { fail, type ActionResult } from "./result";

async function guard() {
  if (!(await isAuthenticated())) throw new Error("Sessão expirada. Entre novamente.");
}

/** Registra uma abertura de app: motivo, minutos combinados e o desfecho. */
export async function logAppOpen(app: string, reason: string, minutes: number, outcome: string): Promise<ActionResult> {
  try {
    await guard();
    if (!isOpenOutcome(outcome)) throw new Error("Resultado inválido.");
    const name = normalizeApp(app) || "app";
    const r = isOpenReason(reason) ? reason : "";
    const m = Math.max(0, Math.min(60, Math.round(Number(minutes) || 0)));
    await repo.addAppOpen(today(), nowTime(), name, r, outcome === "abriu" ? m : 0, outcome);
    revalidatePath("/foco/celular");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setPhoneStepDone(id: string, done: boolean): Promise<ActionResult<{ done: string[] }>> {
  try {
    await guard();
    if (!(PHONE_STEP_IDS as readonly string[]).includes(id)) throw new Error("Passo desconhecido.");
    const cur = new Set(await repo.getPhoneSetup());
    if (done) cur.add(id);
    else cur.delete(id);
    const list = PHONE_STEP_IDS.filter((s) => cur.has(s));
    await repo.savePhoneSetup([...list]);
    revalidatePath("/foco", "layout");
    return { ok: true, done: [...list] };
  } catch (e) {
    return fail(e);
  }
}
