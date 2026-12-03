import { describe, expect, it } from "vitest";
import {
  DEFAULT_DETOX, RULE_IDS, challengeScore, challengeState, dayWindow, formatDuration, habitsFromRules, parseDetoxConfig, phaseForDay,
} from "../lib/detox";

const cfg = { wake: "06:30", sleep: "22:30", coffee: "12:00" };

describe("dayWindow", () => {
  it("primeira hora depois de acordar é sem celular", () => {
    const w = dayWindow(cfg, "06:45");
    expect(w.mode).toBe("manha");
    expect(w.until).toBe("07:30");
    expect(w.minutesLeft).toBe(45);
  });
  it("durante o dia mostra quando as telas desligam", () => {
    const w = dayWindow(cfg, "14:00");
    expect(w.mode).toBe("dia");
    expect(w.screensOff).toBe("20:30");
    expect(w.minutesLeft).toBe(390);
    expect(w.coffeeOk).toBe(false);
  });
  it("café liberado de manhã", () => {
    expect(dayWindow(cfg, "08:00").coffeeOk).toBe(true);
  });
  it("2 horas antes de dormir é noite sem telas", () => {
    expect(dayWindow(cfg, "20:30").mode).toBe("noite");
    expect(dayWindow(cfg, "22:29").mode).toBe("noite");
  });
  it("depois do horário de dormir até acordar", () => {
    const w = dayWindow(cfg, "23:00");
    expect(w.mode).toBe("dormir");
    expect(w.minutesLeft).toBe(450);
    expect(dayWindow(cfg, "03:00").mode).toBe("dormir");
  });
  it("sono depois da meia-noite", () => {
    const late = { wake: "08:00", sleep: "00:30", coffee: "13:00" };
    expect(dayWindow(late, "23:00").mode).toBe("noite");
    expect(dayWindow(late, "22:29").mode).toBe("dia");
    expect(dayWindow(late, "22:30").mode).toBe("noite");
    expect(dayWindow(late, "01:00").mode).toBe("dormir");
    expect(dayWindow(late, "08:10").mode).toBe("manha");
  });
});

describe("challengeState / phaseForDay", () => {
  it("sem início não há desafio", () => {
    expect(challengeState({ start: null, length: 7 }, "2026-12-03").kind).toBe("none");
  });
  it("conta o dia do desafio", () => {
    const s = challengeState({ start: "2026-12-01", length: 7 }, "2026-12-03");
    expect(s).toMatchObject({ kind: "active", day: 3, end: "2026-12-07" });
  });
  it("marca futuro e concluído", () => {
    expect(challengeState({ start: "2026-12-04", length: 7 }, "2026-12-03")).toMatchObject({ kind: "upcoming", inDays: 1 });
    expect(challengeState({ start: "2026-11-20", length: 7 }, "2026-12-03").kind).toBe("finished");
  });
  it("fases do texto: 1-2, 3-4, 5-6, 7", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((d) => phaseForDay(d).key)).toEqual(["abstinencia", "abstinencia", "nevoa", "nevoa", "clareza", "clareza", "decisao"]);
    expect(phaseForDay(14, 14).key).toBe("decisao");
    expect(phaseForDay(1, 14).key).toBe("abstinencia");
  });
});

describe("challengeScore", () => {
  it("considera só as regras ativas e os dias até hoje", () => {
    const checks = [
      { date: "2026-12-01", rule: "manha" },
      { date: "2026-12-01", rule: "noite" },
      { date: "2026-12-01", rule: "x" },
      { date: "2026-12-02", rule: "manha" },
    ];
    const s = challengeScore(checks, "2026-12-01", 7, ["manha", "noite"], "2026-12-02");
    expect(s.days).toHaveLength(2);
    expect(s.perfect).toBe(1);
    expect(s.ratio).toBe(0.75);
  });
});

describe("config", () => {
  it("JSON inválido vira o padrão", () => {
    expect(parseDetoxConfig("{oops")).toEqual(DEFAULT_DETOX);
    expect(parseDetoxConfig(null).rules).toEqual(RULE_IDS);
  });
  it("filtra valores ruins", () => {
    const c = parseDetoxConfig(JSON.stringify({ wake: "25:00", rules: ["manha", "nada"], length: 2, start: "ontem" }));
    expect(c.wake).toBe("06:30");
    expect(c.rules).toEqual(["manha"]);
    expect(c.length).toBe(7);
    expect(c.start).toBeNull();
  });
});

describe("helpers", () => {
  it("formatDuration", () => {
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(60)).toBe("1h");
    expect(formatDuration(95)).toBe("1h35");
  });
  it("habitsFromRules usa os horários da rotina", () => {
    const hs = habitsFromRules({ ...cfg, rules: ["manha", "noite", "mover"] });
    expect(hs.map((h) => h.time)).toEqual(["06:30", "20:30", null]);
    expect(hs[2]).toMatchObject({ type: "quantity", target: 30 });
  });
});
