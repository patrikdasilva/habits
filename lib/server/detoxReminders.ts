import "server-only";
import { CRON_TZ } from "@/lib/cron";
import { fromMin, type DetoxConfig } from "@/lib/detox";
import { appUrl, pushConfig, qstash } from "./push";

export type DetoxSlot = "manha" | "noite" | "cafe";

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Horário (HH:MM) de cada aviso, a partir da rotina. */
export function slotTimes(cfg: Pick<DetoxConfig, "wake" | "sleep" | "coffee">): Record<DetoxSlot, string> {
  return { manha: cfg.wake, noite: fromMin(toMin(cfg.sleep) - 120), cafe: cfg.coffee };
}

/** Texto da notificação de cada slot, calculado com a configuração atual. */
export function slotNotice(slot: DetoxSlot, cfg: Pick<DetoxConfig, "wake">): { title: string; body: string } {
  if (slot === "manha") return { title: "☀️ Primeira hora sem celular", body: `Até ${fromMin(toMin(cfg.wake) + 60)}. Banho, café, leitura, gratidão.` };
  if (slot === "noite") return { title: "🌙 Telas desligam agora", body: "Modo avião e celular na gaveta. Livro, escrita, conversa." };
  return { title: "☕ Último café do dia", body: "Depois disso, só água ou chá sem cafeína." };
}

async function deleteOld(ids: string[]) {
  const client = qstash();
  await Promise.all(ids.filter((id) => id.startsWith("s:")).map((id) => client.schedules.delete(id.slice(2)).catch(() => null)));
}

/** Recria os 3 schedules diários dos avisos de detox e grava os ids em cfg.reminderIds (o chamador salva). */
export async function syncDetoxReminders(cfg: DetoxConfig): Promise<string | null> {
  const push = pushConfig();
  if (!push.ok) {
    return cfg.reminders ? `Avisos salvos, mas o push não está configurado no servidor (falta ${push.missing.join(", ")}).` : null;
  }
  try {
    await deleteOld(cfg.reminderIds);
    const ids: string[] = [];
    if (cfg.reminders) {
      const client = qstash();
      const destination = `${await appUrl()}/api/push/remind`;
      const times = slotTimes(cfg);
      for (const slot of ["manha", "noite", "cafe"] as DetoxSlot[]) {
        const [hh, mm] = times[slot].split(":").map(Number);
        const { scheduleId } = await client.schedules.create({
          scheduleId: `habitos-detox-${slot}-${crypto.randomUUID().slice(0, 8)}`,
          destination,
          cron: `CRON_TZ=${CRON_TZ} ${mm} ${hh} * * *`,
          retries: 1,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "detox", slot }),
        });
        ids.push(`s:${scheduleId}`);
      }
    }
    cfg.reminderIds = ids;
    return null;
  } catch (e) {
    console.error("detox: falha no QStash", e);
    cfg.reminderIds = [];
    return `Salvo, mas o QStash recusou o agendamento dos avisos: ${(e as Error).message}`;
  }
}
