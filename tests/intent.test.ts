import { describe, expect, it } from "vitest";
import { friendlyApp, gateUrl, normalizeApp, parsePhoneSetup, shiftTime, summarizeOpens } from "@/lib/intent";

describe("intent", () => {
  it("normaliza e limita o nome do app", () => {
    expect(normalizeApp("  Instagram<script> ")).toBe("instagramscript");
    expect(normalizeApp("a".repeat(50))).toHaveLength(30);
    expect(normalizeApp(undefined)).toBe("");
  });
  it("nome amigável", () => {
    expect(friendlyApp("tiktok")).toBe("TikTok");
    expect(friendlyApp("meu app")).toBe("Meu app");
    expect(friendlyApp("")).toBe("app");
  });
  it("resume aberturas", () => {
    const s = summarizeOpens([
      { date: "d", app: "instagram", reason: "tedio", minutes: 5, outcome: "abriu" },
      { date: "d", app: "instagram", reason: "tedio", minutes: 0, outcome: "desistiu" },
      { date: "d", app: "tiktok", reason: "responder", minutes: 5, outcome: "abriu" },
    ]);
    expect(s.total).toBe(3);
    expect(s.gaveUp).toBe(1);
    expect(s.apps[0]).toEqual({ app: "instagram", n: 2 });
    expect(s.reasons[0]).toEqual({ reason: "tedio", n: 2 });
  });
  it("parse do checklist", () => {
    expect(parsePhoneSetup('["cinza","x","cinza"]')).toEqual(["cinza"]);
    expect(parsePhoneSetup("lixo")).toEqual([]);
  });
  it("horários e url", () => {
    expect(shiftTime("06:30", 60)).toBe("07:30");
    expect(shiftTime("22:30", -120)).toBe("20:30");
    expect(shiftTime("00:30", -60)).toBe("23:30");
    expect(gateUrl("https://a.com/", "Instagram")).toBe("https://a.com/foco/abrir?app=instagram");
  });
});
