"use client";
import { LifeBuoy, PartyPopper } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logAppOpen } from "@/lib/actions/intent";
import { APP_SCHEMES, OPEN_MINUTES, OPEN_REASONS, type OpenReasonId } from "@/lib/intent";
import { cx } from "@/lib/cx";
import { useUI } from "../Providers";
import { Button } from "../ui";
import { chime, localNotify, mmss } from "./Overlay";

const KEY = "intent_timer";

interface Timer {
  app: string;
  name: string;
  until: number;
  min: number;
}

type Step = "why" | "time" | "suggest" | "going" | "over" | "gaveup";

function readTimer(): Timer | null {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) ?? "null") as Timer | null;
    return t && typeof t.until === "number" ? t : null;
  } catch {
    return null;
  }
}

export function IntentGate({ app, name }: { app: string; name: string }) {
  const { toast } = useUI();
  const [step, setStep] = useState<Step>("why");
  const [reason, setReason] = useState<OpenReasonId | null>(null);
  const [min, setMin] = useState<number>(5);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const [timer, setTimer] = useState<Timer | null>(null);
  const fired = useRef(false);

  // retoma contagem em andamento (sobrevive a recarregar a página)
  useEffect(() => {
    const t = readTimer();
    if (!t) return;
    fired.current = false;
    setTimer(t);
    setLeft(Math.max(0, t.until - Date.now()));
    setStep(t.until > Date.now() ? "going" : "over");
  }, []);

  useEffect(() => {
    if (step !== "going" || !timer) return;
    const tick = () => {
      const l = timer.until - Date.now();
      setLeft(Math.max(0, l));
      if (l <= 0 && !fired.current) {
        fired.current = true;
        localStorage.removeItem(KEY);
        chime();
        void localNotify("Seu tempo acabou", `Já se passaram ${timer.min} min no ${timer.name}. Hora de voltar.`, "/foco");
        setStep("over");
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [step, timer]);

  const log = async (r: OpenReasonId | "", minutes: number, outcome: "abriu" | "desistiu" | "sos") => {
    setBusy(true);
    const res = await logAppOpen(app, r, minutes, outcome);
    setBusy(false);
    if (!res.ok) toast(res.error, "error");
    return res.ok;
  };

  const pick = (id: OpenReasonId) => {
    setReason(id);
    setStep(OPEN_REASONS.find((r) => r.id === id)?.impulse ? "suggest" : "time");
  };

  const go = async () => {
    if (!reason) return;
    await log(reason, min, "abriu");
    const t: Timer = { app, name, min, until: Date.now() + min * 60_000 };
    localStorage.setItem(KEY, JSON.stringify(t));
    fired.current = false;
    setTimer(t);
    setLeft(min * 60_000);
    setStep("going");
  };

  const giveUp = async () => {
    await log(reason ?? "", 0, "desistiu");
    localStorage.removeItem(KEY);
    setStep("gaveup");
  };

  const reset = () => {
    localStorage.removeItem(KEY);
    setTimer(null);
    setReason(null);
    setStep("why");
  };

  const big = "flex min-h-16 w-full items-center rounded-2xl bg-surface px-5 text-left text-lg font-semibold ring-1 ring-surface-2/60 transition hover:ring-accent/50 active:scale-[0.98] disabled:opacity-50";

  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col justify-center gap-6 py-6">
      {step === "why" && (
        <>
          <div>
            <p className="text-sm font-medium text-accent">Respira um segundo</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">Você abriu o {name}.<br />Pra quê?</h1>
          </div>
          <div className="flex flex-col gap-2.5">
            {OPEN_REASONS.map((r) => (
              <button key={r.id} type="button" className={big} onClick={() => pick(r.id)}>{r.label}</button>
            ))}
          </div>
          <Button variant="ghost" onClick={giveUp} loading={busy}>Desisti de abrir</Button>
        </>
      )}

      {step === "time" && (
        <>
          <div>
            <p className="text-sm font-medium text-accent">{OPEN_REASONS.find((r) => r.id === reason)?.label}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">Quanto tempo você precisa?</h1>
            <p className="mt-2 text-muted">Combine antes. Quando acabar, eu aviso.</p>
          </div>
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Minutos">
            {OPEN_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={min === m}
                onClick={() => setMin(m)}
                className={cx(
                  "min-h-20 rounded-2xl text-2xl font-bold tabular-nums ring-1 transition active:scale-95",
                  min === m ? "bg-accent text-bg ring-accent" : "bg-surface ring-surface-2/60",
                )}
              >
                {m}<span className="ml-1 text-sm font-medium opacity-75">min</span>
              </button>
            ))}
          </div>
          <Button variant="primary" className="min-h-14 text-lg" onClick={go} loading={busy}>Ok, vou por {min} min</Button>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setStep("why")}>Voltar</Button>
            <Button variant="ghost" className="flex-1" onClick={giveUp} loading={busy}>Desisti de abrir</Button>
          </div>
        </>
      )}

      {step === "suggest" && (
        <>
          <div>
            <p className="text-sm font-medium text-accent">{OPEN_REASONS.find((r) => r.id === reason)?.label}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">Isso costuma ser uma vontade passageira.</h1>
            <p className="mt-2 text-muted">Dê 3 minutos para ela passar antes de decidir. Se ainda quiser, o {name} continua lá.</p>
          </div>
          <Link
            href="/foco?sos=1"
            onClick={() => void logAppOpen(app, reason ?? "", 0, "sos")}
            className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-lg font-bold text-bg transition hover:brightness-110 active:scale-[0.98]"
          >
            <LifeBuoy size={22} aria-hidden /> Fazer o SOS (3 min)
          </Link>
          <Button variant="secondary" onClick={giveUp} loading={busy}>Desisti de abrir</Button>
          <Button variant="ghost" onClick={() => setStep("time")}>Mesmo assim vou abrir</Button>
        </>
      )}

      {(step === "going" || step === "over") && timer && (
        <div className="flex flex-col items-center gap-4 text-center">
          {step === "going" ? (
            <>
              <h1 className="text-3xl font-bold tracking-tight">Combinado.<br />Volte em {timer.min} min.</h1>
              <p className="text-6xl font-bold tabular-nums text-accent" aria-live="off">{mmss(left)}</p>
              <p className="text-muted">Pode abrir o {timer.name} agora. Eu aviso quando acabar.</p>
              {APP_SCHEMES[timer.app] && (
                <a href={APP_SCHEMES[timer.app]} className="inline-flex min-h-12 items-center rounded-xl bg-accent px-6 font-semibold text-bg">
                  Abrir o {timer.name}
                </a>
              )}
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold tracking-tight">Seu tempo acabou.</h1>
              <p className="text-muted">Já deu. Feche o {timer.name} e volte pro que importa.</p>
              <Link href="/" className="inline-flex min-h-12 items-center rounded-xl bg-accent px-6 font-semibold text-bg">Voltar pro dia</Link>
            </>
          )}
          <Button variant="ghost" onClick={reset}>{step === "going" ? "Cancelar contagem" : "Registrar outra abertura"}</Button>
        </div>
      )}

      {step === "gaveup" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-20 items-center justify-center rounded-3xl bg-surface-2 text-accent"><PartyPopper size={40} aria-hidden /></span>
          <h1 className="text-3xl font-bold tracking-tight">Boa. Você escolheu você.</h1>
          <p className="text-muted">Cada abertura que você não faz treina o cérebro a pedir menos.</p>
          <Link href="/" className="inline-flex min-h-12 items-center rounded-xl bg-accent px-6 font-semibold text-bg">Voltar pro dia</Link>
        </div>
      )}
    </div>
  );
}
