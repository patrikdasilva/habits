import { describe, expect, it } from "vitest";
import { parseHabitPack } from "@/lib/import";

describe("parseHabitPack", () => {
  it("valida e normaliza", () => {
    const p = parseHabitPack(JSON.stringify({ app: "habitos", kind: "habit-pack", habits: [{ name: "Água", type: "quantity", target: 2.8, days: "0123456", category: "Água" }] }), "2026-12-07");
    expect(p.habits[0].input.target).toBe(2.8);
    expect(p.habits[0].category).toBe("Água");
  });
  it("recusa outros arquivos", () => {
    expect(() => parseHabitPack("{}", "2026-12-07")).toThrow();
  });
});
