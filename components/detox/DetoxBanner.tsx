"use client";
import { Brain, ChevronRight, Trophy } from "lucide-react";
import Link from "next/link";
import { dayWindow, phaseForDay, type DetoxConfig, type ChallengeState } from "@/lib/detox";
import { NowCard } from "./NowCard";

/** Faixa na tela Hoje: dia do desafio de detox ou, sem desafio, o aviso da manhã/noite sem telas. */
export function DetoxBanner({ cfg, state, doneToday, now }: { cfg: DetoxConfig; state: ChallengeState; doneToday: number; now: string }) {
  if (state.kind === "active" || state.kind === "finished") {
    const finished = state.kind === "finished";
    return (
      <Link
        href="/foco"
        className="flex items-center gap-3 rounded-2xl bg-surface p-3.5 ring-1 ring-accent/40 transition hover:ring-accent active:scale-[0.99]"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-bg">
          {finished ? <Trophy size={20} aria-hidden /> : <Brain size={20} aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">
            {finished ? "Desafio concluído: hora de decidir" : `Detox · dia ${state.day} de ${state.length} · ${phaseForDay(state.day, state.length).name}`}
          </span>
          <span className="block text-[13px] text-muted">
            {finished ? "Virar hábitos, mais 7 dias ou encerrar" : `${doneToday}/${cfg.rules.length} regras cumpridas hoje`}
          </span>
          {!finished && (
            <span className="mt-0.5 block text-[13px] text-muted">
              <NowCard cfg={cfg} initialNow={now} compact />
            </span>
          )}
        </span>
        <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
      </Link>
    );
  }
  const w = dayWindow(cfg, now);
  if (w.mode !== "manha" && w.mode !== "noite") return null;
  return (
    <Link href="/foco" className="block transition active:scale-[0.99]">
      <NowCard cfg={cfg} initialNow={now} />
    </Link>
  );
}
