"use client";
import { ArrowRight, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { useMemo } from "react";
import { ruleById, formatDuration, type DetoxConfig } from "@/lib/detox";
import { challengeSummary, type MetricSummary } from "@/lib/detox-summary";
import { cx } from "@/lib/cx";
import type { Checkin, FocusSession, Urge } from "@/lib/repo/detox";

interface Props {
  start: string;
  length: number;
  today: string;
  cfg: Pick<DetoxConfig, "rules">;
  checks: { date: string; rule: string }[];
  checkins: Checkin[];
  focus: FocusSession[];
  urges: Urge[];
  journal: { date: string; n: number; minutes: number }[];
  compact?: boolean;
}

const fmt = (m: MetricSummary, v: number | null) => (v == null ? "—" : m.key === "screen_min" ? formatDuration(v) : String(v).replace(".", ","));

function Delta({ m }: { m: MetricSummary }) {
  if (m.delta == null) return <span className="text-xs text-muted">sem comparação</span>;
  const Icon = m.delta === 0 ? Minus : m.delta > 0 ? TrendingUp : TrendingDown;
  const color = m.improved == null ? "text-muted" : m.improved ? "text-accent" : "text-red-400";
  const abs = Math.abs(m.delta);
  const txt = m.key === "screen_min" ? formatDuration(abs) : String(abs).replace(".", ",");
  return (
    <span className={cx("flex items-center gap-1 text-xs font-semibold tabular-nums", color)}>
      <Icon size={13} aria-hidden /> {m.delta > 0 ? "+" : m.delta < 0 ? "−" : ""}{m.delta === 0 ? "igual" : txt}
    </span>
  );
}

function encouragement(good: number, bad: number, pct: number, any: boolean) {
  if (!any) return "Faça o check-in nos próximos dias: é ele que mostra a diferença entre o antes e o depois.";
  if (good >= 3 && bad === 0) return "Seu corpo e sua cabeça sentiram a diferença. Isso é o cérebro se recalibrando, e foi você quem fez.";
  if (good > bad) return "A maior parte dos sinais melhorou. Cada dia sem piloto automático conta.";
  if (pct >= 70) return "Você cumpriu a maioria das regras. Mesmo quando os números demoram, o caminho novo já está sendo aberto.";
  return "Nem tudo mudou ainda, e tudo bem: o cérebro leva tempo. O que importa é que você tentou e aprendeu com os próprios gatilhos.";
}

export function ChallengeSummary({ start, length, today, cfg, checks, checkins, focus, urges, journal, compact }: Props) {
  const s = useMemo(
    () =>
      challengeSummary({
        checkins, urges, focus, checks, start, length, rules: cfg.rules, today,
        journalCount: journal.filter((j) => j.date >= start).reduce((a, j) => a + Number(j.n), 0),
      }),
    [checkins, urges, focus, journal, checks, start, length, cfg.rules, today],
  );
  const withData = s.metrics.filter((m) => m.delta != null);
  const good = withData.filter((m) => m.improved === true).length;
  const bad = withData.filter((m) => m.improved === false).length;
  const hardest = s.hardestRule ? ruleById(s.hardestRule.id) : null;
  const metrics = compact ? s.metrics.filter((m) => m.before != null || m.after != null) : s.metrics;

  return (
    <div className={cx("rounded-2xl bg-surface-2/40 p-3", compact ? "mt-4" : "mt-4 ring-1 ring-accent/30")}>
      <p className="text-sm font-semibold">{compact ? "Antes × agora" : "Antes × depois"}</p>
      <p className="text-xs text-muted">
        Média dos primeiros {s.halfSize} dias contra {compact ? "os dias mais recentes" : `os últimos ${s.halfSize}`}.
      </p>
      {metrics.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Sem check-ins ainda. Registre como você está para ver a evolução.</p>
      ) : (
        <ul className={cx("mt-3 grid gap-2", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
          {metrics.map((m) => (
            <li key={m.key} className="rounded-xl bg-surface p-2.5">
              <p className="text-xs text-muted">{m.label}{m.lowerIsBetter ? " (menor é melhor)" : ""}</p>
              <p className="mt-1 flex items-center gap-1.5 text-base font-bold tabular-nums">
                {fmt(m, m.before)} <ArrowRight size={14} className="text-muted" aria-hidden /> {fmt(m, m.after)}
              </p>
              <Delta m={m} />
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div className="rounded-xl bg-surface p-2.5">
          <dd className="text-lg font-bold tabular-nums">{s.urgesTotal ? `${s.urgesWon}/${s.urgesTotal}` : "—"}</dd>
          <dt className="text-xs text-muted">vontades vencidas</dt>
        </div>
        <div className="rounded-xl bg-surface p-2.5">
          <dd className="text-lg font-bold tabular-nums">{formatDuration(s.focusMinutes)}</dd>
          <dt className="text-xs text-muted">de foco</dt>
        </div>
        <div className="rounded-xl bg-surface p-2.5">
          <dd className="text-lg font-bold tabular-nums">{s.journalCount}</dd>
          <dt className="text-xs text-muted">escrita{s.journalCount === 1 ? "" : "s"}</dt>
        </div>
        <div className="rounded-xl bg-surface p-2.5">
          <dd className="text-lg font-bold tabular-nums">{s.rulePct}%</dd>
          <dt className="text-xs text-muted">das regras</dt>
        </div>
      </dl>

      {!compact && s.topCauses.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          Gatilhos mais comuns: <span className="font-medium text-text">{s.topCauses.map((c) => `${c.cause} (${c.count})`).join(", ")}</span>
        </p>
      )}
      {!compact && hardest && s.hardestRule && (
        <p className="mt-1 text-sm text-muted">
          Regra mais difícil: <span className="font-medium text-text">{hardest.title}</span> ({s.hardestRule.pct}% dos dias)
        </p>
      )}
      {!compact && <p className="mt-3 text-sm font-medium">{encouragement(good, bad, s.rulePct, withData.length > 0)}</p>}
    </div>
  );
}
