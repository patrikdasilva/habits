"use client";
import { Check, Flame } from "lucide-react";
import { startTransition, useOptimistic } from "react";
import { setRuleDone } from "@/lib/actions/detox";
import { MILESTONES, detoxStreak, keyRulesFor, nextMilestone, type DetoxConfig } from "@/lib/detox";
import { cx } from "@/lib/cx";
import { useUI } from "../Providers";
import { Card, ProgressBar } from "../ui";

const QUICK = [
  { rule: "manha", label: "Manhã sem celular" },
  { rule: "noite", label: "Noite sem telas" },
];

/** Sequência de dias com manhã e noite sem tela, marcos e atalhos para marcar o dia de hoje. */
export function StreakCard({ cfg, today, checks }: { cfg: DetoxConfig; today: string; checks: { date: string; rule: string }[] }) {
  const { toast } = useUI();
  const [list, patch] = useOptimistic(checks, (s, p: { rule: string; done: boolean }) =>
    p.done ? [...s, { date: today, rule: p.rule }] : s.filter((c) => !(c.date === today && c.rule === p.rule)),
  );
  const keys = keyRulesFor(cfg);
  const streak = detoxStreak(list, today, keys);
  const next = nextMilestone(streak);
  const prev = [...MILESTONES].reverse().find((m) => m <= streak) ?? 0;
  const doneToday = new Set(list.filter((c) => c.date === today).map((c) => c.rule));

  function toggle(rule: string) {
    const done = !doneToday.has(rule);
    startTransition(async () => {
      patch({ rule, done });
      const r = await setRuleDone(today, rule, done);
      if (!r.ok) toast(r.error, "error");
    });
  }

  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className={cx("flex size-12 shrink-0 items-center justify-center rounded-xl", streak ? "bg-accent text-bg" : "bg-surface-2 text-muted")}>
          <Flame size={24} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-bold leading-none tabular-nums">{streak}</p>
          <p className="mt-1 text-sm text-muted">
            {streak === 1 ? "dia seguido" : "dias seguidos"} com manhã e noite sem tela
          </p>
        </div>
      </div>

      {next && (
        <div className="mt-3">
          <ProgressBar value={(streak - prev) / (next.target - prev)} />
          <p className="mt-1 text-xs text-muted">
            {next.left === 1 ? "Falta 1 dia" : `Faltam ${next.left} dias`} para {next.target} dias
            {next.target === 66 ? " (hábito formado)" : ""}
          </p>
        </div>
      )}

      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Marcos">
        {MILESTONES.map((m) => {
          const got = streak >= m;
          return (
            <li
              key={m}
              className={cx(
                "rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ring-1",
                got ? "bg-accent text-bg ring-accent" : "bg-surface-2/40 text-muted ring-transparent",
              )}
            >
              {m === 66 ? "66 · hábito formado" : m}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {QUICK.map((q) => {
          const on = doneToday.has(q.rule);
          return (
            <button
              key={q.rule}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => toggle(q.rule)}
              className={cx(
                "flex min-h-11 items-center gap-2 rounded-xl px-2.5 text-left text-sm font-medium ring-1 transition active:scale-[0.98]",
                on ? "bg-accent/10 ring-accent/40" : "bg-surface-2/40 ring-transparent",
              )}
            >
              <span className={cx("flex size-6 shrink-0 items-center justify-center rounded-md", on ? "bg-accent text-bg" : "bg-surface-2 text-transparent")}>
                <Check size={15} aria-hidden />
              </span>
              {q.label}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
