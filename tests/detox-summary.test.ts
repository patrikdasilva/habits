import { describe, expect, it } from "vitest";
import { challengeSummary } from "../lib/detox-summary";

const ci = (date: string, energy: number | null, anxiety: number | null, screen_min: number | null = null) => ({ date, energy, anxiety, focus: null, sleep: null, screen_min });

describe("challengeSummary", () => {
  const base = {
    start: "2026-01-01", length: 7, rules: ["a", "b"], journalCount: 4,
    checkins: [
      ci("2026-01-01", 2, 4, 300), ci("2026-01-02", 3, 5, 280), ci("2026-01-03", 1, 3, 320),
      ci("2026-01-04", 5, 1), ci("2026-01-05", 4, 2, 100), ci("2026-01-06", 4, 2, 60), ci("2026-01-07", 4, 3, 80),
      ci("2025-12-30", 5, 5, 999),
    ],
    urges: [
      { date: "2026-01-02", cause: "Tédio", outcome: "venceu" },
      { date: "2026-01-03", cause: "Tédio", outcome: "cedeu" },
      { date: "2026-01-04", cause: "Ansiedade", outcome: "venceu" },
      { date: "2026-01-05", cause: "", outcome: "venceu" },
      { date: "2026-01-20", cause: "Cansaço", outcome: "venceu" },
    ],
    focus: [{ date: "2026-01-02", minutes: 25 }, { date: "2026-01-05", minutes: 50 }, { date: "2025-12-01", minutes: 90 }],
    checks: [
      { date: "2026-01-01", rule: "a" }, { date: "2026-01-02", rule: "a" }, { date: "2026-01-03", rule: "a" },
      { date: "2026-01-04", rule: "a" }, { date: "2026-01-05", rule: "a" }, { date: "2026-01-06", rule: "a" }, { date: "2026-01-07", rule: "a" },
      { date: "2026-01-01", rule: "b" }, { date: "2026-01-02", rule: "b" }, { date: "2026-01-03", rule: "b" },
      { date: "2026-01-03", rule: "zzz" },
    ],
  };

  it("compara primeiros 3 dias com os últimos 3 e ignora dias fora do desafio", () => {
    const s = challengeSummary(base);
    const energy = s.metrics.find((m) => m.key === "energy")!;
    expect(energy.before).toBe(2);
    expect(energy.after).toBe(4);
    expect(energy.delta).toBe(2);
    expect(energy.improved).toBe(true);
    const anx = s.metrics.find((m) => m.key === "anxiety")!;
    expect(anx.before).toBe(4);
    expect(anx.after).toBe(2.3);
    expect(anx.improved).toBe(true);
    const screen = s.metrics.find((m) => m.key === "screen_min")!;
    expect(screen.before).toBe(300);
    expect(screen.after).toBe(80);
    expect(screen.improved).toBe(true);
  });

  it("sem dados nas métricas devolve null", () => {
    const f = challengeSummary(base).metrics.find((m) => m.key === "focus")!;
    expect(f.before).toBeNull();
    expect(f.delta).toBeNull();
    expect(f.improved).toBeNull();
  });

  it("vontades, causas, foco e escrita", () => {
    const s = challengeSummary(base);
    expect(s.urgesTotal).toBe(4);
    expect(s.urgesWon).toBe(3);
    expect(s.topCauses).toEqual([{ cause: "Tédio", count: 2 }, { cause: "Ansiedade", count: 1 }]);
    expect(s.focusMinutes).toBe(75);
    expect(s.journalCount).toBe(4);
  });

  it("regras: percentual geral e a mais difícil", () => {
    const s = challengeSummary(base);
    expect(s.rulePct).toBe(Math.round((10 / 14) * 100));
    expect(s.hardestRule).toEqual({ id: "b", pct: 43 });
  });

  it("limita regras ao dia atual quando o desafio está em andamento", () => {
    const s = challengeSummary({ ...base, today: "2026-01-03" });
    expect(s.daysCounted).toBe(3);
    expect(s.rulePct).toBe(100);
  });

  it("escala a metade para outros tamanhos", () => {
    expect(challengeSummary({ ...base, length: 14 }).halfSize).toBe(6);
    expect(challengeSummary({ ...base, length: 3 }).halfSize).toBe(1);
  });
});
