import { describe, expect, it } from "vitest";
import { DEFAULT_DETOX, detoxStreak, isLowDay, nextMilestone, normalizeDetoxConfig } from "../lib/detox";

const both = (d: string) => [{ date: d, rule: "manha" }, { date: d, rule: "noite" }];

describe("detoxStreak", () => {
  it("conta dias seguidos terminando hoje", () => {
    const c = [...both("2026-03-10"), ...both("2026-03-09"), ...both("2026-03-08")];
    expect(detoxStreak(c, "2026-03-10")).toBe(3);
  });
  it("se hoje está incompleto, conta a partir de ontem", () => {
    const c = [...both("2026-03-09"), ...both("2026-03-08"), { date: "2026-03-10", rule: "manha" }];
    expect(detoxStreak(c, "2026-03-10")).toBe(2);
  });
  it("buraco quebra a sequência", () => {
    const c = [...both("2026-03-10"), ...both("2026-03-08")];
    expect(detoxStreak(c, "2026-03-10")).toBe(1);
  });
  it("sem nada, zero", () => {
    expect(detoxStreak([], "2026-03-10")).toBe(0);
  });
  it("sem regras-chave ativas vale qualquer 1 regra", () => {
    const c = [{ date: "2026-03-10", rule: "mover" }, { date: "2026-03-09", rule: "leitura" }];
    expect(detoxStreak(c, "2026-03-10", [])).toBe(2);
  });
  it("só uma regra-chave ativa basta", () => {
    const c = [{ date: "2026-03-10", rule: "manha" }, { date: "2026-03-09", rule: "manha" }];
    expect(detoxStreak(c, "2026-03-10", ["manha"])).toBe(2);
  });
});

describe("nextMilestone", () => {
  it("acha o próximo marco", () => {
    expect(nextMilestone(0)).toEqual({ target: 3, left: 3 });
    expect(nextMilestone(3)).toEqual({ target: 7, left: 4 });
    expect(nextMilestone(65)).toEqual({ target: 66, left: 1 });
  });
  it("sem marco depois de 100", () => {
    expect(nextMilestone(100)).toBeNull();
  });
});

describe("config extra", () => {
  it("padrões e normalização", () => {
    expect(DEFAULT_DETOX.reminders).toBe(false);
    expect(normalizeDetoxConfig({ lowDay: 9 as never }).lowDay).toBeNull();
    expect(normalizeDetoxConfig({ lowDay: 6, reminders: true, reminderIds: ["s:a"] })).toMatchObject({ lowDay: 6, reminders: true, reminderIds: ["s:a"] });
  });
  it("isLowDay usa o dia da semana", () => {
    expect(isLowDay({ lowDay: 0 }, "2026-03-08")).toBe(true); // domingo
    expect(isLowDay({ lowDay: 0 }, "2026-03-09")).toBe(false);
    expect(isLowDay({ lowDay: null }, "2026-03-08")).toBe(false);
  });
});
