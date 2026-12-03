"use client";
import {
  Bed, BookOpen, CandyOff, ChevronDown, Coffee, Footprints, LifeBuoy, MoonStar, NotebookPen, PenLine, Repeat, Salad,
  Hourglass, Settings2, Smartphone, Sparkles, Sunrise, Target, Timer, Trophy, Wind, WineOff, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { startTransition, useEffect, useMemo, useOptimistic, useState } from "react";
import { createHabitsFromRules, endChallenge, saveCheckin, saveDetoxSettings, setRuleDone, startChallenge } from "@/lib/actions/detox";
import { addDays, formatShort, range, weekdayName, weekdayShort } from "@/lib/date";
import {
  DETOX_RULES, challengeScore, challengeState, formatDuration, fromMin, isLowDay, phaseForDay, ruleById, type DetoxConfig, type JournalKind,
} from "@/lib/detox";
import type { Checkin, FocusSession, Urge } from "@/lib/repo/detox";
import { cx } from "@/lib/cx";
import { useUI } from "../Providers";
import { Sheet } from "../Sheet";
import { Button, Card, Field, Input, ProgressBar, SectionTitle, Segmented, Select, Textarea, Toggle } from "../ui";
import { AltMenu } from "./AltMenu";
import { BoredomTimer } from "./BoredomTimer";
import { ChallengeSummary } from "./ChallengeSummary";
import { FocusTimer, hasRunningFocus } from "./FocusTimer";
import { JournalWriter } from "./JournalWriter";
import { NowCard } from "./NowCard";
import { Priorities, type PriorityItem } from "./Priorities";
import { Breath, SosFlow } from "./SosFlow";
import { Overlay } from "./Overlay";
import { LowDayCard } from "./LowDayCard";
import { StreakCard } from "./StreakCard";

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export const RULE_ICON: Record<string, LucideIcon> = {
  Sunrise, Smartphone, MoonStar, Coffee, Bed, BookOpen, PenLine, CandyOff, Footprints, Salad, WineOff,
};

export interface FocoData {
  today: string;
  now: string;
  cfg: DetoxConfig;
  checks: { date: string; rule: string }[];
  streakChecks: { date: string; rule: string }[];
  lowDone: string[];
  checkins: Checkin[];
  focus: FocusSession[];
  urges: Urge[];
  journal: { date: string; n: number; minutes: number }[];
  from: string;
  suggestions: string[];
  openSos?: boolean;
  phoneSetupDone?: number;
  menu?: string[];
  priorities?: PriorityItem[];
}

type Tool = null | "sos" | "timer" | "write" | "breath" | "boredom";

export function FocoView(d: FocoData) {
  const { today, cfg } = d;
  const [tool, setTool] = useState<Tool>(d.openSos ? "sos" : null);
  const [writeKind, setWriteKind] = useState<JournalKind>("livre");
  const [settings, setSettings] = useState(false);

  // sessão de foco em andamento neste aparelho: reabre o timer
  useEffect(() => {
    if (hasRunningFocus()) setTool("timer");
  }, []);

  const openWrite = (k: JournalKind = "livre") => {
    setWriteKind(k);
    setTool("write");
  };

  const state = challengeState(cfg, today);
  const weekFrom = addDays(today, -6);
  const focusWeek = d.focus.filter((f) => f.date >= weekFrom).reduce((s, f) => s + f.minutes, 0);
  const focusToday = d.focus.filter((f) => f.date === today).reduce((s, f) => s + f.minutes, 0);
  const urgesWeek = d.urges.filter((u) => u.date >= weekFrom);
  const won = urgesWeek.filter((u) => u.outcome === "venceu").length;

  return (
    <div>
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-accent">Detox mental</p>
          <h1 className="text-2xl font-bold tracking-tight lg:text-3xl">Foco</h1>
          <p className="mt-0.5 text-sm text-muted">Use o celular com intenção, não por reflexo.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setSettings(true)} aria-label="Rotina e regras">
          <Settings2 size={18} /> <span className="hidden sm:inline">Rotina e regras</span>
        </Button>
      </header>

      <div className="flex flex-col gap-7 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
        <div className="flex flex-col gap-7">
          <section className="flex flex-col gap-3">
            <NowCard cfg={cfg} initialNow={d.now} />
            {isLowDay(cfg, today) && <LowDayCard key={today} today={today} done={d.lowDone} />}
            <button
              type="button"
              onClick={() => setTool("sos")}
              className="flex min-h-16 items-center gap-3 rounded-2xl bg-accent px-4 text-left text-bg shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition hover:brightness-110 active:scale-[0.98]"
            >
              <LifeBuoy size={24} aria-hidden />
              <span className="flex-1">
                <span className="block font-bold">Deu vontade de pegar o celular?</span>
                <span className="block text-sm text-bg/75">Respire, beba água, dê uma volta. 3 minutos.</span>
              </span>
            </button>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <ToolButton icon={Timer} label="Timer de foco" sub={focusToday ? `${formatDuration(focusToday)} hoje` : "25 · 50 · 90"} onClick={() => setTool("timer")} />
              <ToolButton icon={NotebookPen} label="Escrita livre" sub="15 min" onClick={() => openWrite("livre")} />
              <ToolButton icon={Wind} label="Respirar" sub="1 minuto" onClick={() => setTool("breath")} />
              <ToolButton icon={Hourglass} label="Tédio de propósito" sub="10 min" onClick={() => setTool("boredom")} />
            </div>
            <Link
              href="/foco/celular"
              className="flex min-h-12 items-center gap-3 rounded-2xl bg-surface px-4 ring-1 ring-surface-2/60 transition hover:ring-accent/50 active:scale-[0.98]"
            >
              <Smartphone size={18} className="text-accent" aria-hidden />
              <span className="flex-1 text-sm font-semibold">Arrume o celular</span>
              <span className="text-xs tabular-nums text-muted">{d.phoneSetupDone ?? 0}/8</span>
            </Link>
          </section>

          <Priorities key={`p-${today}`} today={today} initial={d.priorities ?? []} />

          <ChallengeSection d={d} state={state} onSettings={() => setSettings(true)} onWrite={openWrite} />
        </div>

        <div className="flex flex-col gap-7">
          <StreakCard cfg={cfg} today={today} checks={d.streakChecks} />
          <CheckinSection key={today} today={today} initial={d.checkins.find((c) => c.date === today)} />

          <section>
            <SectionTitle right={<span className="text-xs text-muted">últimos 7 dias</span>}>Sua semana</SectionTitle>
            <div className="grid grid-cols-3 gap-2.5">
              <Stat label="Foco" value={formatDuration(focusWeek)} />
              <Stat label="Vontades vencidas" value={urgesWeek.length ? `${won}/${urgesWeek.length}` : "—"} />
              <Stat
                label="Escritas"
                value={String(d.journal.filter((j) => j.date >= weekFrom).reduce((s, j) => s + Number(j.n), 0))}
                href="/foco/diario"
              />
            </div>
          </section>

          <Trends d={d} />

          <AltMenu initial={d.menu ?? []} />

          <section>
            <SectionTitle>Por que isso funciona</SectionTitle>
            <Card className="space-y-2 text-sm text-muted">
              <p>
                Notificações, vídeos curtos, açúcar e cafeína dão recompensa rápida demais. O cérebro se ajusta e passa a precisar de mais
                estímulo para sentir o mesmo: o que antes dava prazer vira só um jeito de não se sentir mal.
              </p>
              <p>
                Reduzir os estímulos por alguns dias recalibra o sistema. 7 dias é o empurrão inicial; um hábito leva em média 66 dias.
                Cada vontade vencida abre uma trilha nova no cérebro.
              </p>
            </Card>
          </section>
        </div>
      </div>

      {tool === "sos" && <SosFlow why={cfg.why} menu={d.menu} onClose={() => setTool(null)} onWrite={() => openWrite("livre")} />}
      {tool === "timer" && <FocusTimer suggestions={d.suggestions} onClose={() => setTool(null)} />}
      {tool === "boredom" && <BoredomTimer onClose={() => setTool(null)} onJournal={() => openWrite("livre")} />}
      {tool === "write" && <JournalWriter initialKind={writeKind} onClose={() => setTool(null)} />}
      {tool === "breath" && (
        <Overlay title="Respiração" onClose={() => setTool(null)}>
          <div className="flex flex-1 flex-col items-center justify-center">
            <Breath cycles={6} onDone={() => setTool(null)} />
          </div>
        </Overlay>
      )}
      <SettingsSheet open={settings} onClose={() => setSettings(false)} cfg={cfg} />
    </div>
  );
}

function ToolButton({ icon: Icon, label, sub, onClick }: { icon: LucideIcon; label: string; sub: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-24 flex-col items-start justify-between gap-2 rounded-2xl bg-surface p-3 text-left ring-1 ring-surface-2/60 transition hover:ring-accent/50 active:scale-[0.97]"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-surface-2 text-accent"><Icon size={19} aria-hidden /></span>
      <span>
        <span className="block text-sm font-semibold leading-tight">{label}</span>
        <span className="block text-xs text-muted tabular-nums">{sub}</span>
      </span>
    </button>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <>
      <p className="text-xl font-bold tabular-nums">{value}</p>
      <p className="text-xs leading-tight text-muted">{label}</p>
    </>
  );
  const cls = "block rounded-2xl bg-surface p-3 ring-1 ring-surface-2/60";
  return href ? <Link href={href} className={cx(cls, "transition hover:ring-accent/50")}>{body}</Link> : <div className={cls}>{body}</div>;
}

/* ---------- Desafio de 7 dias ---------- */

function ChallengeSection({
  d, state, onSettings, onWrite,
}: { d: FocoData; state: ReturnType<typeof challengeState>; onSettings: () => void; onWrite: (k: JournalKind) => void }) {
  const { toast, confirm } = useUI();
  const { cfg, today } = d;
  const [busy, setBusy] = useState(false);

  async function act(fn: () => Promise<{ ok: boolean; error?: string; warning?: string }>, ok?: string) {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) toast(r.error ?? "Erro", "error");
    else if (r.warning) toast(r.warning, "info");
    else if (ok) toast(ok, "success");
  }

  async function toHabits() {
    const yes = await confirm({
      title: "Transformar regras em hábitos?",
      text: `Cria ${cfg.rules.length} hábitos na categoria Detox (com lembrete de manhã e à noite), para acompanhar na tela Hoje.`,
      confirmLabel: "Criar hábitos",
    });
    if (!yes) return false;
    setBusy(true);
    const r = await createHabitsFromRules();
    setBusy(false);
    if (!r.ok) {
      toast(r.error, "error");
      return false;
    }
    toast(r.created ? `${r.created} hábitos criados` : "Os hábitos já existiam", "success");
    if (r.warning) toast(r.warning, "info");
    return true;
  }

  if (state.kind === "none" || state.kind === "upcoming") {
    return (
      <section>
        <SectionTitle>Desafio de 7 dias</SectionTitle>
        <Card>
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-accent"><Sparkles size={22} /></span>
            <div className="min-w-0">
              <p className="font-semibold">{state.kind === "upcoming" ? "Começa amanhã" : "Reset mental em 7 dias"}</p>
              <p className="mt-0.5 text-sm text-muted">
                {cfg.rules.length} regras, todos os dias. O cérebro aceita melhor quando tem prazo: dias 1 e 2 são abstinência, 3 e 4 névoa,
                5 e 6 clareza, e no 7º você decide.
              </p>
            </div>
          </div>
          <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
            {cfg.rules.map((id) => {
              const r = ruleById(id)!;
              const Icon = RULE_ICON[r.icon] ?? Sparkles;
              return (
                <li key={id} className="flex items-center gap-2 text-sm">
                  <Icon size={15} className="shrink-0 text-accent" aria-hidden /> {r.short}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {state.kind === "none" ? (
              <>
                <Button variant="primary" loading={busy} onClick={() => act(() => startChallenge("today", cfg.length), "Desafio começou. Dia 1!")}>
                  Começar hoje
                </Button>
                <Button onClick={() => act(() => startChallenge("tomorrow", cfg.length), "Desafio marcado para amanhã")} disabled={busy}>Começar amanhã</Button>
              </>
            ) : (
              <Button onClick={() => act(endChallenge, "Desafio cancelado")} disabled={busy}>Cancelar</Button>
            )}
            <Button variant="ghost" onClick={onSettings}>Ajustar regras</Button>
          </div>
          <p className="mt-3 text-xs text-muted">
            Prepare antes: delete os apps de redes do celular, coloque o despertador longe da cama e separe um livro e um caderno.
          </p>
        </Card>
        {cfg.history.length > 0 && (
          <p className="mt-2 px-1 text-xs text-muted">
            Desafios anteriores: {cfg.history.slice(-3).map((h) => `${formatShort(h.start)} (${h.score}%)`).join(" · ")}
          </p>
        )}
      </section>
    );
  }

  const score = challengeScore(d.checks, state.start, state.length, cfg.rules, today);

  if (state.kind === "finished") {
    return (
      <section>
        <SectionTitle>Desafio concluído</SectionTitle>
        <Card>
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-bg"><Trophy size={24} /></span>
            <div>
              <p className="text-lg font-bold">{state.length} dias completos</p>
              <p className="text-sm text-muted">{Math.round(score.ratio * 100)}% das regras cumpridas · {score.perfect} dia{score.perfect === 1 ? "" : "s"} perfeito{score.perfect === 1 ? "" : "s"}</p>
            </div>
          </div>
          <ChallengeGrid d={d} start={state.start} length={state.length} selected={null} onSelect={() => null} />
          <ChallengeSummary start={state.start} length={state.length} today={today} cfg={cfg} checks={d.checks} checkins={d.checkins} focus={d.focus} urges={d.urges} journal={d.journal} />
          <p className="mt-4 text-sm text-muted">
            Agora é a decisão: voltar para o que era antes ou seguir o caminho novo. Hábito leva em média 66 dias. Transforme as regras em
            hábitos diários e acompanhe pela tela Hoje.
          </p>
          <div className="mt-4 grid gap-2">
            <Button variant="primary" loading={busy} onClick={async () => { if (await toHabits()) await act(endChallenge); }}>
              <Repeat size={17} /> Seguir: virar hábitos
            </Button>
            <Button disabled={busy} onClick={async () => { await act(endChallenge); await act(() => startChallenge("today", 7), "Mais 7 dias. Bora!"); }}>
              Mais 7 dias de desafio
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => act(endChallenge, "Desafio encerrado")}>Encerrar</Button>
          </div>
        </Card>
      </section>
    );
  }

  return <ActiveChallenge d={d} state={state} score={score} onWrite={onWrite} onEnd={() => act(endChallenge, "Desafio encerrado")} onHabits={toHabits} />;
}

function ActiveChallenge({
  d, state, score, onWrite, onEnd, onHabits,
}: {
  d: FocoData;
  state: Extract<ReturnType<typeof challengeState>, { kind: "active" }>;
  score: ReturnType<typeof challengeScore>;
  onWrite: (k: JournalKind) => void;
  onEnd: () => void;
  onHabits: () => unknown;
}) {
  const { toast, confirm } = useUI();
  const { cfg, today } = d;
  const [selected, setSelected] = useState(today);
  const [open, setOpen] = useState<string | null>(null);
  const [checks, patch] = useOptimistic(d.checks, (s, p: { date: string; rule: string; done: boolean }) =>
    p.done ? [...s, { date: p.date, rule: p.rule }] : s.filter((c) => !(c.date === p.date && c.rule === p.rule)),
  );
  const doneSet = new Set(checks.filter((c) => c.date === selected).map((c) => c.rule));
  const phase = phaseForDay(state.day, state.length);
  const selDay = range(state.start, selected).length;

  function toggle(rule: string) {
    const done = !doneSet.has(rule);
    startTransition(async () => {
      patch({ date: selected, rule, done });
      const r = await setRuleDone(selected, rule, done);
      if (!r.ok) toast(r.error, "error");
    });
  }

  return (
    <section>
      <SectionTitle right={<span className="text-xs text-muted tabular-nums">{Math.round(score.ratio * 100)}% até aqui</span>}>
        Desafio · dia {state.day} de {state.length}
      </SectionTitle>
      <Card>
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-accent text-bg">
            <span className="text-[10px] font-semibold uppercase leading-none">dia</span>
            <span className="text-lg font-bold leading-none tabular-nums">{state.day}</span>
          </span>
          <div className="min-w-0">
            <p className="font-semibold">Fase: {phase.name}</p>
            <p className="mt-0.5 text-sm text-muted">{phase.text}</p>
            <p className="mt-1.5 text-sm font-medium">{phase.action}</p>
            {phase.key === "nevoa" && (
              <Button size="sm" className="mt-2" onClick={() => onWrite("manha")}><PenLine size={15} /> Escrita da manhã</Button>
            )}
          </div>
        </div>

        <ChallengeGrid d={{ ...d, checks }} start={state.start} length={state.length} selected={selected} onSelect={setSelected} />
        {state.day >= 4 && (
          <ChallengeSummary compact start={state.start} length={state.length} today={today} cfg={cfg} checks={checks} checkins={d.checkins} focus={d.focus} urges={d.urges} journal={d.journal} />
        )}

        <div className="mb-2 mt-5 flex items-baseline justify-between">
          <p className="text-sm font-semibold">{selected === today ? "Regras de hoje" : `Regras do dia ${selDay}`}</p>
          <p className="text-xs text-muted tabular-nums">{doneSet.size}/{cfg.rules.length}</p>
        </div>
        <ProgressBar value={cfg.rules.length ? doneSet.size / cfg.rules.length : 0} className="mb-3" />
        <ul className="flex flex-col gap-1.5">
          {cfg.rules.map((id) => {
            const r = ruleById(id)!;
            const Icon = RULE_ICON[r.icon] ?? Sparkles;
            const done = doneSet.has(id);
            const expanded = open === id;
            return (
              <li key={id} className={cx("rounded-xl ring-1 transition-colors", done ? "bg-accent/10 ring-accent/40" : "bg-surface-2/40 ring-transparent")}>
                <div className="flex items-center gap-2 p-1.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    onClick={() => toggle(id)}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 text-left active:scale-[0.99]"
                  >
                    <span className={cx("flex size-8 shrink-0 items-center justify-center rounded-lg transition", done ? "bg-accent text-bg" : "bg-surface-2 text-accent")}>
                      <Icon size={17} aria-hidden />
                    </span>
                    <span className={cx("min-w-0 text-[15px] font-medium leading-snug", done && "text-text")}>{r.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : id)}
                    aria-expanded={expanded}
                    aria-label={`Por que: ${r.title}`}
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted hover:text-text"
                  >
                    <ChevronDown size={18} className={cx("transition", expanded && "rotate-180")} />
                  </button>
                </div>
                {expanded && (
                  <div className="animate-fade-in space-y-1.5 px-3 pb-3 text-sm">
                    <p className="text-muted">{r.why}</p>
                    <p><span className="font-semibold">Na prática: </span>{r.tip}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={onHabits}><Repeat size={15} /> Virar hábitos</Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              if (await confirm({ title: "Desistir do desafio?", text: "O progresso fica salvo no histórico. Você pode recomeçar quando quiser.", confirmLabel: "Encerrar", danger: true })) onEnd();
            }}
          >
            Encerrar desafio
          </Button>
        </div>
      </Card>
    </section>
  );
}

function ChallengeGrid({
  d, start, length, selected, onSelect,
}: { d: Pick<FocoData, "checks" | "cfg" | "today">; start: string; length: number; selected: string | null; onSelect: (date: string) => void }) {
  const days = Array.from({ length }, (_, i) => addDays(start, i));
  const active = new Set(d.cfg.rules);
  return (
    <div className="hide-scroll -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
      {days.map((date, i) => {
        const future = date > d.today;
        const done = d.checks.filter((c) => c.date === date && active.has(c.rule)).length;
        const ratio = d.cfg.rules.length ? done / d.cfg.rules.length : 0;
        const on = date === selected;
        return (
          <button
            key={date}
            type="button"
            disabled={future}
            onClick={() => onSelect(date)}
            aria-pressed={on}
            aria-label={`Dia ${i + 1}: ${done} de ${d.cfg.rules.length} regras`}
            className={cx(
              "flex min-w-11 flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs transition disabled:opacity-40",
              on ? "bg-surface-2 ring-1 ring-accent" : "hover:bg-surface-2/60",
            )}
          >
            <span className="text-muted">{weekdayShort(date)}</span>
            <span className="relative flex size-8 items-center justify-center">
              <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="var(--color-surface-2)" strokeWidth="4" />
                {!future && (
                  <circle cx="18" cy="18" r="15" fill="none" stroke="var(--color-accent)" strokeWidth="4" strokeLinecap="round" strokeDasharray={94.25} strokeDashoffset={94.25 * (1 - ratio)} />
                )}
              </svg>
              <span className="relative font-bold tabular-nums">{i + 1}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Check-in ---------- */

const SCALES: { key: "energy" | "anxiety" | "focus" | "sleep"; label: string; low: string; high: string }[] = [
  { key: "energy", label: "Energia", low: "esgotado", high: "cheio" },
  { key: "anxiety", label: "Ansiedade", low: "calmo", high: "muito ansioso" },
  { key: "focus", label: "Foco", low: "disperso", high: "afiado" },
  { key: "sleep", label: "Sono da noite", low: "péssimo", high: "ótimo" },
];

function CheckinSection({ today, initial }: { today: string; initial?: Checkin }) {
  const { toast } = useUI();
  const [v, setV] = useState({
    energy: initial?.energy ?? null,
    anxiety: initial?.anxiety ?? null,
    focus: initial?.focus ?? null,
    sleep: initial?.sleep ?? null,
    screen_min: initial?.screen_min != null ? String(initial.screen_min) : "",
    note: initial?.note ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setDirty(true);
  };

  async function save() {
    setBusy(true);
    const r = await saveCheckin({ date: today, ...v });
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    setDirty(false);
    toast("Check-in salvo", "success");
  }

  return (
    <section>
      <SectionTitle right={initial && !dirty ? <span className="text-xs text-muted">salvo</span> : undefined}>Check-in de hoje</SectionTitle>
      <Card className="space-y-4">
        {SCALES.map((s) => (
          <div key={s.key}>
            <div className="mb-1.5 flex items-baseline justify-between">
              <p className="text-sm font-medium">{s.label}</p>
              <p className="text-xs text-muted">1 {s.low} · 5 {s.high}</p>
            </div>
            <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={s.label}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={v[s.key] === n}
                  onClick={() => set(s.key, v[s.key] === n ? null : n)}
                  className={cx(
                    "min-h-10 rounded-lg text-sm font-semibold tabular-nums transition active:scale-95",
                    v[s.key] === n ? "bg-accent text-bg" : "bg-surface-2 text-muted hover:text-text",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        ))}
        <Field label="Tempo de tela ontem (min)" hint="Veja em Ajustes › Tempo de Uso (iPhone) ou Bem-estar digital (Android).">
          <Input inputMode="numeric" value={v.screen_min} onChange={(e) => set("screen_min", e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="Ex.: 180" />
        </Field>
        <Field label="Como você está?">
          <Textarea rows={2} value={v.note} onChange={(e) => set("note", e.target.value)} placeholder="Uma linha sobre o dia" maxLength={500} />
        </Field>
        <Button variant="primary" className="w-full" onClick={save} loading={busy} disabled={!dirty}>Salvar check-in</Button>
      </Card>
    </section>
  );
}

/* ---------- Tendências ---------- */

function Trends({ d }: { d: FocoData }) {
  const days = range(d.from, d.today);
  const byDate = useMemo(() => new Map(d.checkins.map((c) => [c.date, c])), [d.checkins]);
  const focusBy = new Map<string, number>();
  for (const f of d.focus) focusBy.set(f.date, (focusBy.get(f.date) ?? 0) + f.minutes);
  const maxFocus = Math.max(25, ...focusBy.values());
  const screens = d.checkins.filter((c) => c.screen_min != null);
  const maxScreen = Math.max(60, ...screens.map((c) => c.screen_min!));
  const causes = new Map<string, number>();
  for (const u of d.urges) if (u.cause) causes.set(u.cause, (causes.get(u.cause) ?? 0) + 1);
  const topCauses = [...causes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const hasAny = d.checkins.length || d.focus.length || d.urges.length;

  return (
    <section>
      <SectionTitle right={<span className="text-xs text-muted">14 dias</span>}>Evolução</SectionTitle>
      {!hasAny ? (
        <Card className="text-sm text-muted">
          Faça o check-in, use o timer e o SOS: aqui aparece como energia, ansiedade, foco, sono e tempo de tela mudam ao longo dos dias.
        </Card>
      ) : (
        <Card className="space-y-4">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Target size={14} className="text-accent" /> Minutos de foco</p>
            <Bars days={days} value={(date) => focusBy.get(date) ?? 0} max={maxFocus} label={(n) => formatDuration(n)} />
          </div>
          {screens.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Smartphone size={14} className="text-accent" /> Tempo de tela (informado)</p>
              <Bars days={days} value={(date) => byDate.get(date)?.screen_min ?? 0} max={maxScreen} label={(n) => formatDuration(n)} />
            </div>
          )}
          {d.checkins.length > 0 && (
            <div className="space-y-1.5">
              {SCALES.map((s) => (
                <div key={s.key} className="flex items-center gap-2">
                  <p className="w-24 shrink-0 text-xs text-muted">{s.label}</p>
                  <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
                    {days.map((date) => {
                      const val = byDate.get(date)?.[s.key];
                      return (
                        <span
                          key={date}
                          title={`${formatShort(date)}: ${val ?? "—"}`}
                          className="aspect-square rounded-[4px] bg-surface-2"
                          style={val ? { backgroundColor: `color-mix(in srgb, var(--color-accent) ${val * 20}%, var(--color-surface-2))` } : undefined}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
              <p className="pt-1 text-[11px] text-muted">Mais claro = nota mais alta. Na ansiedade, o ideal é ficar mais escuro com o tempo.</p>
            </div>
          )}
          {topCauses.length > 0 && (
            <p className="text-sm text-muted">
              Seus gatilhos mais comuns: <span className="font-medium text-text">{topCauses.map(([c, n]) => `${c} (${n})`).join(", ")}</span>
            </p>
          )}
        </Card>
      )}
    </section>
  );
}

function Bars({ days, value, max, label }: { days: string[]; value: (d: string) => number; max: number; label: (n: number) => string }) {
  return (
    <div>
      <div className="flex h-20 items-end gap-[3px]">
        {days.map((date) => {
          const n = value(date);
          return (
            <div key={date} className="flex h-full flex-1 items-end" title={`${formatShort(date)}: ${label(n)}`}>
              <div className={cx("w-full rounded-t-[3px]", n ? "bg-accent" : "bg-surface-2")} style={{ height: n ? `${Math.max(6, (n / max) * 100)}%` : "3px" }} />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        <span>{formatShort(days[0])}</span>
        <span>hoje</span>
      </div>
    </div>
  );
}

/* ---------- Ajustes ---------- */

function SettingsSheet({ open, onClose, cfg }: { open: boolean; onClose: () => void; cfg: DetoxConfig }) {
  const { toast } = useUI();
  const [s, setS] = useState({ wake: cfg.wake, sleep: cfg.sleep, coffee: cfg.coffee, why: cfg.why, rules: cfg.rules, length: cfg.length, reminders: cfg.reminders, lowDay: cfg.lowDay });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setS({ wake: cfg.wake, sleep: cfg.sleep, coffee: cfg.coffee, why: cfg.why, rules: cfg.rules, length: cfg.length, reminders: cfg.reminders, lowDay: cfg.lowDay });
  }, [open, cfg]);

  async function save() {
    setBusy(true);
    const r = await saveDetoxSettings(s);
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    if (r.warning) toast(r.warning, "info");
    else toast("Rotina salva", "success");
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Rotina e regras"
      footer={<Button variant="primary" className="w-full" onClick={save} loading={busy}>Salvar</Button>}
    >
      <div className="space-y-5 pb-2">
        <div className="grid grid-cols-3 gap-2.5">
          <Field label="Acordo às"><Input type="time" value={s.wake} onChange={(e) => setS({ ...s, wake: e.target.value })} /></Field>
          <Field label="Durmo às"><Input type="time" value={s.sleep} onChange={(e) => setS({ ...s, sleep: e.target.value })} /></Field>
          <Field label="Café até"><Input type="time" value={s.coffee} onChange={(e) => setS({ ...s, coffee: e.target.value })} /></Field>
        </div>
        <p className="-mt-2 text-xs text-muted">A primeira hora depois de acordar e as 2 horas antes de dormir ficam sem celular.</p>
        <div className="flex items-center gap-3 rounded-xl bg-surface-2/40 px-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Avisos nos horários-chave</span>
            <span className="block text-xs text-muted">
              Notificação ao acordar ({s.wake}), quando as telas desligam ({fromMin(toMinutes(s.sleep) - 120)}) e no último café ({s.coffee}).
            </span>
          </span>
          <Toggle label="Avisos nos horários-chave" checked={s.reminders} onChange={(reminders) => setS({ ...s, reminders })} />
        </div>
        <Field label="Dia de baixo estímulo" hint="Um dia por semana com menos telas, açúcar e barulho.">
          <Select value={s.lowDay ?? ""} onChange={(e) => setS({ ...s, lowDay: e.target.value === "" ? null : Number(e.target.value) })}>
            <option value="">Nenhum</option>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => <option key={i} value={i}>{weekdayName(i)}</option>)}
          </Select>
        </Field>
        <Field label="Meu porquê" hint="Aparece quando você aperta o SOS.">
          <Textarea rows={2} value={s.why} maxLength={280} onChange={(e) => setS({ ...s, why: e.target.value })} placeholder="Ex.: quero estar presente com minha família e voltar a ler" />
        </Field>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-muted">Duração do desafio</p>
          <Segmented<number> value={s.length} onChange={(length) => setS({ ...s, length })} options={[7, 14, 21, 30].map((n) => ({ value: n, label: `${n} dias` }))} />
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-muted">Regras do desafio</p>
          <ul className="divide-y divide-surface-2 rounded-xl bg-surface-2/40">
            {DETOX_RULES.map((r) => {
              const Icon = RULE_ICON[r.icon] ?? Sparkles;
              const on = s.rules.includes(r.id);
              return (
                <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                  <Icon size={17} className="shrink-0 text-accent" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{r.title}</span>
                    <span className="block text-xs text-muted">{r.short}</span>
                  </span>
                  <Toggle
                    label={r.title}
                    checked={on}
                    onChange={(v) => setS({ ...s, rules: v ? [...s.rules, r.id] : s.rules.filter((x) => x !== r.id) })}
                  />
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-muted">O texto original pede as 11. Se precisar das redes para trabalho, mantenha a regra e use só no computador ou no máximo 1h.</p>
        </div>
      </div>
    </Sheet>
  );
}
