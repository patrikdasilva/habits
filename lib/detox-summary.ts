// Resumo do desafio: antes (primeiros dias) × depois (últimos dias). Funções puras.
import { addDays } from "./date";

export const SUMMARY_METRICS = [
  { key: "energy", label: "Energia", lowerIsBetter: false, unit: "" },
  { key: "anxiety", label: "Ansiedade", lowerIsBetter: true, unit: "" },
  { key: "focus", label: "Foco", lowerIsBetter: false, unit: "" },
  { key: "sleep", label: "Sono", lowerIsBetter: false, unit: "" },
  { key: "screen_min", label: "Tempo de tela", lowerIsBetter: true, unit: "min" },
] as const;
export type SummaryMetricKey = (typeof SUMMARY_METRICS)[number]["key"];

export interface SummaryInput {
  checkins: { date: string; energy: number | null; anxiety: number | null; focus: number | null; sleep: number | null; screen_min: number | null }[];
  urges: { date: string; cause: string; outcome: string }[];
  focus: { date: string; minutes: number }[];
  journalCount: number;
  checks: { date: string; rule: string }[];
  start: string;
  length: number;
  rules: string[];
  /** Hoje: limita as regras contadas aos dias já passados (padrão: o desafio todo). */
  today?: string;
}

export interface MetricSummary {
  key: SummaryMetricKey;
  label: string;
  unit: string;
  lowerIsBetter: boolean;
  before: number | null;
  after: number | null;
  delta: number | null;
  /** true = melhorou, false = piorou, null = igual ou sem dados */
  improved: boolean | null;
}

export interface ChallengeSummaryResult {
  metrics: MetricSummary[];
  urgesWon: number;
  urgesTotal: number;
  topCauses: { cause: string; count: number }[];
  focusMinutes: number;
  journalCount: number;
  rulePct: number;
  hardestRule: { id: string; pct: number } | null;
  daysCounted: number;
  halfSize: number;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const round1 = (n: number) => Math.round(n * 10) / 10;

export function challengeSummary(inp: SummaryInput): ChallengeSummaryResult {
  const { start, length, rules } = inp;
  const end = addDays(start, length - 1);
  const halfSize = Math.max(1, Math.round((length * 3) / 7));
  const firstEnd = addDays(start, halfSize - 1);
  const lastStart = addDays(start, length - halfSize);
  const inChallenge = (d: string) => d >= start && d <= end;

  const metrics: MetricSummary[] = SUMMARY_METRICS.map((m) => {
    const vals = (from: string, to: string) =>
      inp.checkins.filter((c) => c.date >= from && c.date <= to).map((c) => c[m.key]).filter((v): v is number => typeof v === "number");
    const b = avg(vals(start, firstEnd));
    const a = avg(vals(lastStart, end));
    const before = b == null ? null : round1(b);
    const after = a == null ? null : round1(a);
    const delta = before == null || after == null ? null : round1(after - before);
    const improved = delta == null || delta === 0 ? null : m.lowerIsBetter ? delta < 0 : delta > 0;
    return { key: m.key, label: m.label, unit: m.unit, lowerIsBetter: m.lowerIsBetter, before, after, delta, improved };
  });

  const urges = inp.urges.filter((u) => inChallenge(u.date));
  const causes = new Map<string, number>();
  for (const u of urges) if (u.cause) causes.set(u.cause, (causes.get(u.cause) ?? 0) + 1);
  const topCauses = [...causes.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([cause, count]) => ({ cause, count }));

  const focusMinutes = Math.round(inp.focus.filter((f) => inChallenge(f.date)).reduce((s, f) => s + f.minutes, 0));

  const last = inp.today && inp.today < end ? inp.today : end;
  const daysCounted = last < start ? 0 : Math.round((Date.parse(last + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86_400_000) + 1;
  const active = new Set(rules);
  const per = new Map<string, number>(rules.map((r) => [r, 0]));
  for (const c of inp.checks) if (c.date >= start && c.date <= last && active.has(c.rule)) per.set(c.rule, (per.get(c.rule) ?? 0) + 1);
  const totalDone = [...per.values()].reduce((s, n) => s + n, 0);
  const rulePct = daysCounted && rules.length ? Math.round((totalDone / (daysCounted * rules.length)) * 100) : 0;
  let hardest: { id: string; pct: number } | null = null;
  if (daysCounted && rules.length) {
    for (const [id, n] of per) {
      const pct = Math.round((n / daysCounted) * 100);
      if (!hardest || pct < hardest.pct) hardest = { id, pct };
    }
  }

  return {
    metrics,
    urgesWon: urges.filter((u) => u.outcome === "venceu").length,
    urgesTotal: urges.length,
    topCauses,
    focusMinutes,
    journalCount: inp.journalCount,
    rulePct,
    hardestRule: hardest,
    daysCounted,
    halfSize,
  };
}
