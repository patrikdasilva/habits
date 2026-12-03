// Lógica pura da "intenção ao abrir apps" e do guia "Arrume o celular".

export const OPEN_REASONS = [
  { id: "responder", label: "Responder alguém", impulse: false },
  { id: "trabalho", label: "Algo de trabalho", impulse: false },
  { id: "especifico", label: "Ver algo específico", impulse: false },
  { id: "tedio", label: "Tédio / automático", impulse: true },
  { id: "ansiedade", label: "Ansiedade", impulse: true },
] as const;

export type OpenReasonId = (typeof OPEN_REASONS)[number]["id"];
export const OPEN_OUTCOMES = ["abriu", "desistiu", "sos"] as const;
export type OpenOutcome = (typeof OPEN_OUTCOMES)[number];
export const OPEN_MINUTES = [5, 10, 15] as const;

export const isOpenReason = (s: unknown): s is OpenReasonId => OPEN_REASONS.some((r) => r.id === s);
export const isOpenOutcome = (s: unknown): s is OpenOutcome => (OPEN_OUTCOMES as readonly string[]).includes(s as string);
export const reasonLabel = (id: string) => OPEN_REASONS.find((r) => r.id === id)?.label ?? id;

/** Normaliza o nome do app vindo da URL: minúsculas, só letras/números/espaço/-/_/., até 30 caracteres. */
export function normalizeApp(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._ -]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 30)
    .trim();
}

const FRIENDLY: Record<string, string> = {
  instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X", twitter: "X", facebook: "Facebook",
  whatsapp: "WhatsApp", reddit: "Reddit", kwai: "Kwai", linkedin: "LinkedIn", telegram: "Telegram",
};

/** Nome amigável: "instagram" -> "Instagram"; desconhecido vira Capitalizado; vazio vira "app". */
export function friendlyApp(app: string): string {
  const a = normalizeApp(app);
  if (!a) return "app";
  return FRIENDLY[a] ?? a.charAt(0).toUpperCase() + a.slice(1);
}

export interface AppOpen {
  date: string;
  app: string;
  reason: string;
  minutes: number;
  outcome: string;
}

export interface OpenStats {
  total: number;
  gaveUp: number;
  reasons: { reason: string; n: number }[];
  apps: { app: string; n: number }[];
}

export function summarizeOpens(rows: AppOpen[]): OpenStats {
  const reasons = new Map<string, number>();
  const apps = new Map<string, number>();
  let gaveUp = 0;
  for (const r of rows) {
    if (r.outcome === "desistiu") gaveUp++;
    if (r.reason) reasons.set(r.reason, (reasons.get(r.reason) ?? 0) + 1);
    apps.set(r.app, (apps.get(r.app) ?? 0) + 1);
  }
  return {
    total: rows.length,
    gaveUp,
    reasons: [...reasons].map(([reason, n]) => ({ reason, n })).sort((a, b) => b.n - a.n || a.reason.localeCompare(b.reason)),
    apps: [...apps].map(([app, n]) => ({ app, n })).sort((a, b) => b.n - a.n || a.app.localeCompare(b.app)),
  };
}

/* ---------- Guia "Arrume o celular" ---------- */

export const PHONE_STEP_IDS = ["cinza", "notificacoes", "tela-inicial", "apps", "limites", "foco", "carregador", "automacao"] as const;
export const PHONE_STEP_TOTAL = PHONE_STEP_IDS.length;

export function parsePhoneSetup(raw: string | null | undefined): string[] {
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(v)) return [];
    return [...new Set(v.filter((x): x is string => typeof x === "string" && (PHONE_STEP_IDS as readonly string[]).includes(x)))];
  } catch {
    return [];
  }
}

export const SHORTCUT_APPS = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "youtube", label: "YouTube" },
  { id: "x", label: "X" },
  { id: "facebook", label: "Facebook" },
  { id: "whatsapp", label: "WhatsApp" },
] as const;

/** Links que abrem o app nativo direto (o iPhone pede confirmação na primeira vez). */
export const APP_SCHEMES: Record<string, string> = {
  instagram: "instagram://app",
  tiktok: "snssdk1233://",
  youtube: "youtube://",
  x: "twitter://",
  facebook: "fb://",
  whatsapp: "whatsapp://",
};

export const gateUrl = (origin: string, app: string) => `${origin.replace(/\/+$/, "")}/foco/abrir?app=${encodeURIComponent(normalizeApp(app))}`;

/** "HH:MM" mais/menos minutos, dando a volta no dia. */
export function shiftTime(t: string, delta: number): string {
  const [h, m] = t.split(":").map(Number);
  const total = (((h * 60 + m + delta) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
