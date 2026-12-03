"use client";
import { Coffee, ListTodo, Pause, PenLine, Play, Plus, Square, Target } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { logFocus } from "@/lib/actions/detox";
import { saveTask } from "@/lib/actions/tasks";
import { today as todayStr } from "@/lib/date";
import { FOCUS_PRESETS } from "@/lib/detox";
import { useUI } from "../Providers";
import { Button, Chip, Field, Input } from "../ui";
import { chime, localNotify, mmss, Overlay, useWakeLock } from "./Overlay";
import { cx } from "@/lib/cx";

const KEY = "foco-timer-v1";

interface Running {
  kind: "focus" | "break";
  minutes: number;
  label: string;
  endAt: number | null; // null = pausado
  remaining: number; // ms restantes quando pausado
  distractions: number;
  notes?: string[]; // "estacionamento" de pensamentos (ausente em estados antigos)
}

const load = (): Running | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const r = JSON.parse(raw) as Running;
    return { ...r, notes: Array.isArray(r.notes) ? r.notes.filter((n) => typeof n === "string") : [] };
  } catch {
    return null;
  }
};
const store = (r: Running | null) => {
  try {
    if (r) localStorage.setItem(KEY, JSON.stringify(r));
    else localStorage.removeItem(KEY);
  } catch {
    /* modo privado */
  }
};

/** Há uma sessão de foco salva neste aparelho? (para reabrir o timer ao voltar à tela) */
export const hasRunningFocus = () => typeof window !== "undefined" && !!load();

const leftOf = (r: Running, now: number) => (r.endAt == null ? r.remaining : r.endAt - now);

export function FocusTimer({ suggestions, onClose }: { suggestions: string[]; onClose: () => void }) {
  const { toast, confirm } = useUI();
  const [run, setRun] = useState<Running | null>(() => (typeof window === "undefined" ? null : load()));
  const [finished, setFinished] = useState<null | { kind: "focus" | "break"; minutes: number; label: string; distractions: number; notes: string[] }>(null);
  const [noting, setNoting] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [label, setLabel] = useState(run?.label ?? "");
  const [minutes, setMinutes] = useState(25);
  const [custom, setCustom] = useState("");
  useWakeLock(!!run?.endAt);

  const update = useCallback((r: Running | null) => {
    store(r);
    setRun(r);
  }, []);

  const complete = useCallback(
    async (r: Running) => {
      update(null);
      setFinished({ kind: r.kind, minutes: r.minutes, label: r.label, distractions: r.distractions, notes: r.notes ?? [] });
      chime();
      if (r.kind === "focus") {
        void localNotify("Sessão de foco concluída", `${r.minutes} min${r.label ? ` em “${r.label}”` : ""}. Hora de uma pausa.`);
        const res = await logFocus(r.minutes, r.label, r.distractions, true);
        if (!res.ok) toast(res.error, "error");
      } else void localNotify("Pausa encerrada", "Pronto para mais um bloco de foco?");
    },
    [toast, update],
  );

  useEffect(() => {
    if (!run?.endAt) return;
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (run.endAt && n >= run.endAt) {
        clearInterval(id);
        void complete(run);
      }
    }, 250);
    return () => clearInterval(id);
  }, [run, complete]);

  function start(kind: "focus" | "break", mins: number, lbl = label) {
    setFinished(null);
    setNoting(false);
    setNoteText("");
    const n = Date.now();
    setNow(n);
    update({ kind, minutes: mins, label: lbl.trim(), endAt: n + mins * 60_000, remaining: mins * 60_000, distractions: 0, notes: [] });
    if (kind === "focus" && "Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => null);
  }

  async function stop() {
    if (!run) return;
    const elapsed = run.minutes * 60_000 - leftOf(run, Date.now());
    const mins = Math.floor(elapsed / 60_000);
    if (run.kind === "break") return update(null);
    const ok = await confirm({
      title: "Encerrar a sessão?",
      text: mins >= 1 ? `Os ${mins} min feitos ficam registrados.` : "Menos de 1 minuto: nada será registrado.",
      confirmLabel: "Encerrar",
    });
    if (!ok) return;
    update(null);
    if (mins >= 1) {
      const res = await logFocus(mins, run.label, run.distractions, false);
      if (!res.ok) toast(res.error, "error");
      else toast(`${mins} min de foco registrados`, "success");
    }
    if (run.notes?.length) setFinished({ kind: "focus", minutes: Math.max(1, mins), label: run.label, distractions: run.distractions, notes: run.notes });
  }

  function addNote() {
    const t = noteText.trim().slice(0, 200);
    if (!run || !t) return;
    update({ ...run, notes: [...(run.notes ?? []), t], distractions: run.distractions + 1 });
    setNoteText("");
    setNoting(false);
    toast("Anotado. Volte ao foco.", "success");
  }

  async function toTask(i: number) {
    if (!finished) return;
    const title = finished.notes[i];
    const r = await saveTask({
      title, notes: "", category_id: null, priority: 0, recurrence: "none", days: null, month_day: null, date: todayStr(), time: null, reminder: false,
    });
    if (!r.ok) return toast(r.error, "error");
    setFinished({ ...finished, notes: finished.notes.filter((_, j) => j !== i) });
    toast("Virou tarefa para hoje", "success");
  }

  const togglePause = () => {
    if (!run) return;
    const n = Date.now();
    setNow(n);
    if (run.endAt) update({ ...run, endAt: null, remaining: run.endAt - n });
    else update({ ...run, endAt: n + run.remaining });
  };

  const left = run ? leftOf(run, now) : 0;
  const total = run ? run.minutes * 60_000 : 1;
  const ratio = run ? 1 - left / total : 0;
  const R = 130;
  const C = 2 * Math.PI * R;

  return (
    <Overlay title={run?.kind === "break" ? "Pausa" : "Timer de foco"} onClose={onClose} closeLabel={run ? "Minimizar" : "Fechar"}>
      <div className="flex flex-1 flex-col justify-center py-6">
        {run ? (
          <div className="flex flex-col items-center">
            {run.label && <p className="mb-4 max-w-full truncate text-center text-lg font-semibold">{run.label}</p>}
            <div className="relative" style={{ width: 2 * R + 16, height: 2 * R + 16, maxWidth: "80vw", maxHeight: "80vw" }}>
              <svg viewBox={`0 0 ${2 * R + 16} ${2 * R + 16}`} className="size-full -rotate-90">
                <circle cx={R + 8} cy={R + 8} r={R} fill="none" stroke="var(--color-surface-2)" strokeWidth={8} />
                <circle
                  cx={R + 8} cy={R + 8} r={R} fill="none" stroke="var(--color-accent)" strokeWidth={8} strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={C * (1 - ratio)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-6xl font-bold tabular-nums tracking-tight">{mmss(left)}</p>
                <p className="mt-1 text-sm text-muted">{run.endAt ? (run.kind === "break" ? "respire, alongue, olhe longe" : "uma coisa de cada vez") : "pausado"}</p>
              </div>
            </div>
            {run.kind === "focus" && (
              <button
                type="button"
                onClick={() => update({ ...run, distractions: run.distractions + 1 })}
                className="mt-6 rounded-full bg-surface px-4 py-2 text-sm text-muted ring-1 ring-surface-2 transition active:scale-95"
              >
                Me distraí · <span className="font-semibold tabular-nums text-text">{run.distractions}</span>
              </button>
            )}
            {run.kind === "focus" && (
              <div className="mt-3 w-full max-w-sm">
                {noting ? (
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      addNote();
                    }}
                  >
                    <Input
                      autoFocus
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="O que veio à cabeça?"
                      aria-label="Pensamento para resolver depois"
                      maxLength={200}
                    />
                    <Button type="submit" variant="primary" disabled={!noteText.trim()}>Anotar</Button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setNoting(true)}
                    className="mx-auto flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm text-muted ring-1 ring-surface-2 transition active:scale-95"
                  >
                    <PenLine size={14} /> Anotar pensamento{run.notes?.length ? <span className="font-semibold tabular-nums text-text"> · {run.notes.length}</span> : null}
                  </button>
                )}
              </div>
            )}
            <div className="mt-6 flex gap-3">
              <Button onClick={togglePause} className="min-w-32">
                {run.endAt ? <><Pause size={18} /> Pausar</> : <><Play size={18} /> Continuar</>}
              </Button>
              <Button variant="ghost" onClick={stop}><Square size={16} /> Encerrar</Button>
            </div>
          </div>
        ) : finished ? (
          <div className="animate-pop-in text-center">
            <span className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-accent text-bg">
              {finished.kind === "focus" ? <Target size={30} /> : <Coffee size={28} />}
            </span>
            <h2 className="text-2xl font-bold tracking-tight">{finished.kind === "focus" ? `${finished.minutes} min de foco` : "Pausa encerrada"}</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">
              {finished.kind === "focus"
                ? finished.distractions === 0
                  ? "Nenhuma distração. Isso é atenção de verdade."
                  : `${finished.distractions} distração${finished.distractions > 1 ? "ões" : ""} percebida${finished.distractions > 1 ? "s" : ""}. Perceber já é treino.`
                : "Pronto para mais um bloco?"}
            </p>
            {finished.notes.length > 0 && (
              <div className="mx-auto mt-6 max-w-sm rounded-2xl bg-surface p-3 text-left ring-1 ring-surface-2">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"><ListTodo size={14} /> Para resolver depois</p>
                <ul className="flex flex-col gap-1.5">
                  {finished.notes.map((n, i) => (
                    <li key={`${i}-${n}`} className="flex items-center gap-2 text-sm">
                      <span className="min-w-0 flex-1 break-words">{n}</span>
                      <Button size="sm" onClick={() => void toTask(i)}>Virar tarefa</Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-8 grid gap-2.5">
              {finished.kind === "focus" ? (
                <>
                  <Button variant="primary" onClick={() => start("break", finished.minutes >= 50 ? 10 : 5, finished.label)}>
                    <Coffee size={18} /> Pausa de {finished.minutes >= 50 ? 10 : 5} min, longe da tela
                  </Button>
                  <Button onClick={() => start("focus", finished.minutes, finished.label)}><Plus size={18} /> Mais um bloco</Button>
                </>
              ) : (
                <Button variant="primary" onClick={() => start("focus", minutes, finished.label)}><Play size={18} /> Novo bloco de {minutes} min</Button>
              )}
              <Button variant="ghost" onClick={onClose}>Fechar</Button>
            </div>
          </div>
        ) : (
          <div className="animate-pop-in">
            <h2 className="text-2xl font-bold tracking-tight">Uma coisa de cada vez</h2>
            <p className="mt-1 text-muted">Celular em outro cômodo, uma aba aberta, não perturbe ligado.</p>
            <Field label="No que você vai focar?" className="mt-6">
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex.: relatório, estudar, ler" maxLength={80} />
            </Field>
            {suggestions.length > 0 && (
              <div className="hide-scroll -mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5">
                {suggestions.slice(0, 8).map((s) => (
                  <Chip key={s} active={label === s} onClick={() => setLabel(s)} className="max-w-56"><span className="truncate">{s}</span></Chip>
                ))}
              </div>
            )}
            <p className="mb-1.5 mt-6 text-[13px] font-medium text-muted">Duração</p>
            <div className="grid grid-cols-4 gap-2">
              {FOCUS_PRESETS.map((p) => (
                <button
                  key={p.min}
                  type="button"
                  onClick={() => { setMinutes(p.min); setCustom(""); }}
                  className={cx("flex min-h-16 flex-col items-center justify-center rounded-xl transition active:scale-95", minutes === p.min && !custom ? "bg-accent text-bg" : "bg-surface-2 text-text")}
                >
                  <span className="text-lg font-bold tabular-nums">{p.min}</span>
                  <span className={cx("text-[11px]", minutes === p.min && !custom ? "text-bg/80" : "text-muted")}>{p.label}</span>
                </button>
              ))}
              <Input
                inputMode="numeric"
                placeholder="min"
                aria-label="Minutos personalizados"
                value={custom}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 3);
                  setCustom(v);
                  if (Number(v) > 0) setMinutes(Math.min(240, Number(v)));
                }}
                className="min-h-16 text-center text-lg font-bold"
              />
            </div>
            <Button variant="primary" className="mt-8 w-full" onClick={() => start("focus", minutes)}>
              <Play size={18} /> Começar {minutes} min
            </Button>
          </div>
        )}
      </div>
    </Overlay>
  );
}
