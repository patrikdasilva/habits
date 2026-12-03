// Detox mental: regras do desafio de 7 dias, fases, janelas do dia e cálculos puros (testáveis).
import { addDays, diffDays, isDate, isTime, weekday } from "./date";

export interface DetoxRule {
  id: string;
  title: string;
  short: string;
  why: string;
  tip: string;
  icon: string; // nome do ícone lucide (ver components/detox/icons)
}

export const DETOX_RULES: DetoxRule[] = [
  {
    id: "manha",
    title: "Sem celular ao acordar",
    short: "1ª hora do dia sem celular",
    why: "Você acorda num estado calmo e criativo. Pegar o celular na cama joga o cérebro direto no modo alerta, como acordar levando um soco.",
    tip: "Use essa hora para um banho com calma, um bom café da manhã, ler, escrever, rezar e agradecer.",
    icon: "Sunrise",
  },
  {
    id: "redes",
    title: "Redes sociais fora do celular",
    short: "Sem apps de redes (ou no máx. 1h)",
    why: "Rede social no bolso de quem está viciado é tentação que sempre vence. Desativar notificação não basta.",
    tip: "Delete Instagram, TikTok e afins. Se precisa para trabalho, use no computador e com horário marcado.",
    icon: "Smartphone",
  },
  {
    id: "noite",
    title: "Noite sem telas",
    short: "2h antes de dormir sem tela",
    why: "A luz atrapalha a melatonina e o conteúdo deixa o cérebro em alerta. É como tentar dormir depois de um energético.",
    tip: "Modo avião, celular na gaveta ou fora do quarto. Leia um livro físico, escreva sobre o dia, converse, separe a roupa de amanhã.",
    icon: "MoonStar",
  },
  {
    id: "cafe",
    title: "Sem cafeína depois do almoço",
    short: "Café só de manhã",
    why: "A cafeína fica horas no sangue: o café das 15h ainda está pela metade às 21h e rouba o sono profundo.",
    tip: "Café é ferramenta para o foco da manhã, não para sobreviver ao dia. Se der, corte de vez nestes dias.",
    icon: "Coffee",
  },
  {
    id: "cochilo",
    title: "Proibido cochilar",
    short: "Sem soneca durante o dia",
    why: "A soneca bagunça o relógio biológico e empurra o sono da noite.",
    tip: "Cansado? Aguenta. À noite você dorme mais cedo, mais rápido e melhor.",
    icon: "Bed",
  },
  {
    id: "leitura",
    title: "Troque o vídeo pela leitura",
    short: "Ler em vez de vídeo curto",
    why: "Vídeo curto é recompensa instantânea sem esforço. Ler obriga o cérebro a imaginar, pensar e fazer conexões.",
    tip: "Deixe um livro sempre por perto. Deu vontade do celular? Leia uma página. Só uma. Depois veja se quer continuar.",
    icon: "BookOpen",
  },
  {
    id: "escrita",
    title: "Escreva quando estiver ansioso",
    short: "Escrever para esvaziar a cabeça",
    why: "Ansiedade é pensamento acumulado. Escrever é a válvula de escape e ajuda a ver o problema de outro ângulo.",
    tip: "Não precisa ser bonito nem fazer sentido. Abra a Escrita livre e bote pra fora por 15 minutos.",
    icon: "PenLine",
  },
  {
    id: "acucar",
    title: "Corte o açúcar",
    short: "Sem açúcar",
    why: "Açúcar dá prazer instantâneo e depois uma queda brutal: uma montanha-russa de energia.",
    tip: "Os 3 primeiros dias são os piores. Do 4º em diante a energia fica estável o dia todo.",
    icon: "CandyOff",
  },
  {
    id: "mover",
    title: "Mexa-se 30 minutos",
    short: "30 min de movimento",
    why: "Movimento é um antidepressivo natural e ajuda o cérebro a criar novas conexões, memória e foco.",
    tip: "Não precisa ser academia. Caminhar conta. Dançar conta.",
    icon: "Footprints",
  },
  {
    id: "comida",
    title: "Comida de verdade",
    short: "Nada de fast food",
    why: "Fast food é desenhado para viciar: sal, açúcar e gordura na medida exata.",
    tip: "Coma comida que estraga e que sua avó reconheceria. Se tem propaganda, desconfie.",
    icon: "Salad",
  },
  {
    id: "alcool",
    title: "Sem álcool",
    short: "Zero álcool",
    why: "Álcool deprime o sistema nervoso. Limpar e sujar de novo é lavar o carro na chuva.",
    tip: "Fique os 7 dias sem. Depois você decide se volta.",
    icon: "WineOff",
  },
];

export const RULE_IDS = DETOX_RULES.map((r) => r.id);
export const ruleById = (id: string) => DETOX_RULES.find((r) => r.id === id);

/* ---------- Configuração (guardada em settings, chave "detox") ---------- */

export interface DetoxConfig {
  start: string | null; // início do desafio atual (null = sem desafio)
  length: number; // duração em dias
  rules: string[]; // regras ativas
  wake: string; // HH:MM
  sleep: string; // HH:MM
  coffee: string; // último horário para cafeína
  why: string; // motivo pessoal, aparece no SOS
  history: { start: string; end: string; score: number }[];
  reminders: boolean; // avisos push nos horários-chave
  reminderIds: string[]; // ids dos schedules do QStash ("s:<id>")
  lowDay: number | null; // dia da semana (0-6) de baixo estímulo
}

export const DEFAULT_DETOX: DetoxConfig = {
  start: null,
  length: 7,
  rules: [...RULE_IDS],
  wake: "06:30",
  sleep: "22:30",
  coffee: "12:00",
  why: "",
  history: [],
  reminders: false,
  reminderIds: [],
  lowDay: null,
};

/** Mescla um JSON salvo (possivelmente antigo ou inválido) com os padrões. */
export function parseDetoxConfig(raw: string | null | undefined): DetoxConfig {
  let o: Partial<DetoxConfig> = {};
  try {
    o = raw ? JSON.parse(raw) : {};
  } catch {
    o = {};
  }
  return normalizeDetoxConfig(o);
}

export function normalizeDetoxConfig(o: Partial<DetoxConfig>): DetoxConfig {
  const rules = Array.isArray(o.rules) ? RULE_IDS.filter((id) => o.rules!.includes(id)) : DEFAULT_DETOX.rules;
  const length = Number.isInteger(o.length) && o.length! >= 3 && o.length! <= 66 ? o.length! : 7;
  return {
    start: isDate(o.start) ? o.start : null,
    length,
    rules: rules.length ? rules : DEFAULT_DETOX.rules,
    wake: isTime(o.wake) ? o.wake : DEFAULT_DETOX.wake,
    sleep: isTime(o.sleep) ? o.sleep : DEFAULT_DETOX.sleep,
    coffee: isTime(o.coffee) ? o.coffee : DEFAULT_DETOX.coffee,
    why: typeof o.why === "string" ? o.why.trim().slice(0, 280) : "",
    history: Array.isArray(o.history)
      ? o.history.filter((h) => h && isDate(h.start) && isDate(h.end)).slice(-20).map((h) => ({ start: h.start, end: h.end, score: Number(h.score) || 0 }))
      : [],
    reminders: o.reminders === true,
    reminderIds: Array.isArray(o.reminderIds) ? o.reminderIds.filter((x): x is string => typeof x === "string").slice(0, 10) : [],
    lowDay: Number.isInteger(o.lowDay) && o.lowDay! >= 0 && o.lowDay! <= 6 ? o.lowDay! : null,
  };
}

/* ---------- Desafio ---------- */

export type ChallengeState =
  | { kind: "none" }
  | { kind: "upcoming"; start: string; inDays: number }
  | { kind: "active"; start: string; day: number; length: number; end: string }
  | { kind: "finished"; start: string; length: number; end: string };

export function challengeState(cfg: Pick<DetoxConfig, "start" | "length">, today: string): ChallengeState {
  if (!cfg.start) return { kind: "none" };
  const end = addDays(cfg.start, cfg.length - 1);
  const day = diffDays(today, cfg.start) + 1;
  if (day < 1) return { kind: "upcoming", start: cfg.start, inDays: 1 - day };
  if (day > cfg.length) return { kind: "finished", start: cfg.start, length: cfg.length, end };
  return { kind: "active", start: cfg.start, day, length: cfg.length, end };
}

export interface Phase {
  key: string;
  name: string;
  text: string;
  action: string;
}

/** Fase do desafio pelo dia (escala proporcional quando o desafio não tem 7 dias). */
export function phaseForDay(day: number, length = 7): Phase {
  const d = length === 7 ? day : Math.max(1, Math.round((day / length) * 7));
  if (d <= 2)
    return {
      key: "abstinencia",
      name: "Abstinência",
      text: "Irritação, tédio extremo, vontade de desistir e até dor de cabeça se você cortou o café. É esperado: é a prova de que o cérebro estava viciado.",
      action: "Não precisa ser produtivo. Só sobreviva. Quando bater a vontade, use o SOS.",
    };
  if (d <= 4)
    return {
      key: "nevoa",
      name: "Névoa mental",
      text: "A irritação diminui, mas tudo parece em câmera lenta. O cérebro está se recalibrando. É temporário.",
      action: "Comece a escrever de manhã: o que sonhou, o que sente. Qualquer coisa.",
    };
  if (d <= 6)
    return {
      key: "clareza",
      name: "Clareza",
      text: "Você acorda mais disposto, a comida simples fica mais gostosa, as ideias aparecem do nada. O sistema está voltando ao normal.",
      action: "Repare nas coisas simples e anote no check-in como está se sentindo.",
    };
  return {
    key: "decisao",
    name: "Decisão",
    text: "Você completou. Agora sabe a diferença entre o antes e o depois.",
    action: "Escolha: voltar ao de antes ou seguir o caminho novo, transformando as regras em hábitos.",
  };
}

/* ---------- Janelas do dia ---------- */

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const fromMin = (m: number) => {
  const v = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
};
/** n dentro de [a, b) num relógio de 24h (o intervalo pode passar da meia-noite). */
const norm = (m: number) => ((m % 1440) + 1440) % 1440;
const inRange = (n: number, a: number, b: number) => {
  const x = norm(a);
  const y = norm(b);
  return x <= y ? n >= x && n < y : n >= x || n < y;
};

export type WindowMode = "manha" | "dia" | "noite" | "dormir";

export interface DayWindow {
  mode: WindowMode;
  title: string;
  text: string;
  until: string; // HH:MM em que a janela termina
  minutesLeft: number;
  coffeeOk: boolean;
  screensOff: string; // horário em que as telas desligam
  phoneFreeUntil: string; // fim da primeira hora sem celular
}

export function dayWindow(cfg: Pick<DetoxConfig, "wake" | "sleep" | "coffee">, now: string): DayWindow {
  const n = toMin(now);
  const wake = toMin(cfg.wake);
  const sleep = toMin(cfg.sleep);
  const morningEnd = wake + 60;
  const off = sleep - 120;
  const left = (to: number) => norm(to - n);
  const coffeeOk = inRange(n, wake - 60, toMin(cfg.coffee));
  const base = { coffeeOk, screensOff: fromMin(off), phoneFreeUntil: fromMin(morningEnd) };

  if (inRange(n, wake, morningEnd))
    return { ...base, mode: "manha", title: "Primeira hora sem celular", text: "Cérebro ainda calmo. Banho, café da manhã, leitura, oração, gratidão.", until: fromMin(morningEnd), minutesLeft: left(morningEnd) };
  if (inRange(n, sleep, wake))
    return { ...base, mode: "dormir", title: "Hora de dormir", text: "Celular fora do quarto. Amanhã a primeira hora também é sem tela.", until: fromMin(wake), minutesLeft: left(wake) };
  if (inRange(n, off, sleep))
    return { ...base, mode: "noite", title: "Noite sem telas", text: "Modo avião e celular na gaveta. Livro físico, escrita, conversa, roupa de amanhã.", until: fromMin(sleep), minutesLeft: left(sleep) };
  return { ...base, mode: "dia", title: "Dia com intenção", text: "Use o celular de propósito, não por reflexo. Bateu a vontade? Respire antes.", until: fromMin(off), minutesLeft: left(off) };
}

export function formatDuration(min: number): string {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h${String(r).padStart(2, "0")}` : `${h}h`;
}

/* ---------- Pontuação ---------- */

/** Fração de regras cumpridas por dia do desafio. */
export function challengeScore(checks: { date: string; rule: string }[], start: string, length: number, rules: string[], today: string) {
  const end = addDays(start, length - 1);
  const last = today < end ? today : end;
  const active = new Set(rules);
  const days: { date: string; done: number; total: number }[] = [];
  for (let d = start; d <= last; d = addDays(d, 1)) {
    const done = checks.filter((c) => c.date === d && active.has(c.rule)).length;
    days.push({ date: d, done, total: rules.length });
  }
  const total = days.reduce((s, d) => s + d.total, 0);
  const done = days.reduce((s, d) => s + d.done, 0);
  const perfect = days.filter((d) => d.total > 0 && d.done === d.total).length;
  return { days, ratio: total ? done / total : 0, perfect };
}

/* ---------- Ferramentas ---------- */

export const URGE_TRIGGERS = ["Tédio", "Ansiedade", "Cansaço", "Automático", "Solidão", "Fuga de tarefa"] as const;

export const JOURNAL_KINDS = {
  livre: {
    label: "Desabafo",
    hint: "Ansiedade é pensamento acumulado. Bote pra fora, sem filtro.",
    prompts: ["O que está ocupando a minha cabeça agora?", "Do que eu tenho medo de verdade?", "O que eu controlo nisso? O que não controlo?", "Qual é o menor próximo passo?"],
  },
  manha: {
    label: "Manhã",
    hint: "Antes do celular. O que sonhou, como acordou, o que importa hoje.",
    prompts: ["Como eu acordei?", "O que sonhei?", "Pelo que sou grato hoje?", "Qual é a única coisa que fará o dia valer?"],
  },
  noite: {
    label: "Noite",
    hint: "Escreva sobre o dia que passou e esvazie a cabeça antes de dormir.",
    prompts: ["O que deu certo hoje?", "Quando eu peguei o celular sem querer?", "Do que eu senti falta?", "O que fica para amanhã?"],
  },
} as const;
export type JournalKind = keyof typeof JOURNAL_KINDS;
export const isJournalKind = (k: unknown): k is JournalKind => typeof k === "string" && k in JOURNAL_KINDS;

export const FOCUS_PRESETS = [
  { min: 25, label: "Pomodoro" },
  { min: 50, label: "Bloco" },
  { min: 90, label: "Profundo" },
];

/** Sugestões de hábitos para manter as regras depois do desafio (hábito leva ~66 dias). */
export function habitsFromRules(cfg: Pick<DetoxConfig, "rules" | "wake" | "sleep" | "coffee">) {
  const off = fromMin(toMin(cfg.sleep) - 120);
  const all: Record<string, { name: string; time: string | null; reminder: boolean; type: "check" | "quantity"; target?: number; unit?: string; step?: number }> = {
    manha: { name: "Primeira hora sem celular", time: cfg.wake, reminder: true, type: "check" },
    redes: { name: "Redes sociais só com hora marcada", time: null, reminder: false, type: "check" },
    noite: { name: "Telas desligadas (noite sem telas)", time: off, reminder: true, type: "check" },
    cafe: { name: "Sem café depois do almoço", time: cfg.coffee, reminder: false, type: "check" },
    cochilo: { name: "Sem cochilo", time: null, reminder: false, type: "check" },
    leitura: { name: "Ler em vez de rolar o feed", time: null, reminder: false, type: "quantity", target: 10, unit: "páginas", step: 1 },
    escrita: { name: "Escrever 15 minutos", time: null, reminder: false, type: "check" },
    acucar: { name: "Sem açúcar", time: null, reminder: false, type: "check" },
    mover: { name: "Mexer o corpo", time: null, reminder: false, type: "quantity", target: 30, unit: "min", step: 10 },
    comida: { name: "Comida de verdade", time: null, reminder: false, type: "check" },
    alcool: { name: "Sem álcool", time: null, reminder: false, type: "check" },
  };
  return cfg.rules.filter((id) => all[id]).map((id) => ({ rule: id, ...all[id] }));
}

/* ---------- Dia de baixo estímulo ---------- */

export const LOW_DAY_ITEMS = [
  { id: "telas", title: "Sem telas recreativas (só o necessário)" },
  { id: "fone", title: "Sem fone/música de fundo" },
  { id: "acucar", title: "Sem açúcar e sem café" },
  { id: "arlivre", title: "Tempo ao ar livre" },
  { id: "refeicoes", title: "Refeições sem tela" },
  { id: "papel", title: "Ler ou escrever no papel" },
];

export function isLowDay(cfg: Pick<DetoxConfig, "lowDay">, date: string): boolean {
  return cfg.lowDay != null && weekday(date) === cfg.lowDay;
}

/* ---------- Sequência e marcos ---------- */

export const MILESTONES = [3, 7, 21, 30, 66, 100];

/**
 * Dias seguidos (terminando hoje, ou ontem se hoje ainda não está completo) em que todas as
 * regras-chave foram cumpridas. Sem regras-chave (lista vazia), vale qualquer 1 regra.
 */
export function detoxStreak(
  checks: { date: string; rule: string }[],
  today: string,
  keyRules: string[] = ["manha", "noite"],
): number {
  const byDate = new Map<string, Set<string>>();
  for (const c of checks) {
    if (!byDate.has(c.date)) byDate.set(c.date, new Set());
    byDate.get(c.date)!.add(c.rule);
  }
  const ok = (d: string) => {
    const set = byDate.get(d);
    if (!set) return false;
    return keyRules.length ? keyRules.every((r) => set.has(r)) : set.size >= 1;
  };
  let d = ok(today) ? today : addDays(today, -1);
  let n = 0;
  while (ok(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Regras-chave efetivas: as que estão em cfg.rules (lista vazia = qualquer 1 regra). */
export function keyRulesFor(cfg: Pick<DetoxConfig, "rules">): string[] {
  return ["manha", "noite"].filter((r) => cfg.rules.includes(r));
}

export function nextMilestone(streak: number): { target: number; left: number } | null {
  const target = MILESTONES.find((m) => m > streak);
  return target ? { target, left: target - streak } : null;
}
