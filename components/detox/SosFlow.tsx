"use client";
import { BookOpen, Footprints, GlassWater, PenLine, Trophy, Wind } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { logUrge } from "@/lib/actions/detox";
import { URGE_TRIGGERS } from "@/lib/detox";
import { useUI } from "../Providers";
import { Button, Chip } from "../ui";
import { chime, mmss, Overlay, useWakeLock } from "./Overlay";
import { cx } from "@/lib/cx";

const INHALE = 4000;
const HOLD = 1500;
const EXHALE = 6000;
const CYCLE = INHALE + HOLD + EXHALE;

/** Respiração guiada: círculo que cresce (inspira), segura e encolhe (solta). */
export function Breath({ cycles = 5, onDone }: { cycles?: number; onDone: () => void }) {
  const [t, setT] = useState(0);
  const start = useRef<number | null>(null);
  const done = useRef(false);
  const cb = useRef(onDone);
  useEffect(() => {
    cb.current = onDone;
  });
  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      if (start.current == null) start.current = now;
      const el = now - start.current;
      setT(el);
      if (el >= cycles * CYCLE) {
        if (!done.current) {
          done.current = true;
          cb.current();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cycles]);

  const n = Math.min(cycles, Math.floor(t / CYCLE) + 1);
  const p = t % CYCLE;
  const phase = p < INHALE ? "Inspire pelo nariz" : p < INHALE + HOLD ? "Segure" : "Solte devagar";
  const scale = p < INHALE ? 0.45 + 0.55 * (p / INHALE) : p < INHALE + HOLD ? 1 : 1 - 0.55 * ((p - INHALE - HOLD) / EXHALE);

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex size-64 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-accent/10" />
        <div
          className="absolute inset-0 rounded-full bg-accent/30 ring-2 ring-accent/60"
          style={{ transform: `scale(${scale})`, transition: "transform 80ms linear" }}
          aria-hidden
        />
        <p className="relative text-center text-lg font-semibold" aria-live="polite">{phase}</p>
      </div>
      <p className="mt-6 text-sm text-muted tabular-nums">Respiração {n} de {cycles}</p>
    </div>
  );
}

type Step = "start" | "breath" | "water" | "move" | "result" | "won" | "lost";

export function SosFlow({ why, menu = [], onClose, onWrite }: { why: string; menu?: string[]; onClose: () => void; onWrite: () => void }) {
  const { toast } = useUI();
  const [step, setStep] = useState<Step>("start");
  const [cause, setCause] = useState("");
  const [walkEnd, setWalkEnd] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [pick, setPick] = useState<number>(() => (menu.length ? Math.floor(Math.random() * menu.length) : 0)); // índice sorteado no menu de alternativas
  useWakeLock(step === "breath" || walkEnd != null);

  useEffect(() => {
    if (walkEnd == null) return;
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= walkEnd) {
        clearInterval(id);
        setWalkEnd(null);
        chime();
        setStep("result");
      }
    }, 250);
    return () => clearInterval(id);
  }, [walkEnd]);

  function another() {
    if (!menu.length) return;
    setPick((cur) => {
      if (menu.length === 1) return 0;
      let n = Math.floor(Math.random() * menu.length);
      if (n === cur) n = (n + 1) % menu.length;
      return n;
    });
  }
  const suggestion = menu.length ? menu[pick % menu.length] : null;

  async function finish(outcome: "venceu" | "cedeu") {
    setStep(outcome === "venceu" ? "won" : "lost");
    const r = await logUrge(cause, outcome);
    if (!r.ok) toast(r.error, "error");
  }

  return (
    <Overlay title="SOS · vontade de pegar o celular" onClose={onClose}>
      <div className="flex flex-1 flex-col justify-center py-6">
        {step === "start" && (
          <div className="animate-pop-in text-center">
            <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-accent"><Wind size={26} /></span>
            <h2 className="text-2xl font-bold tracking-tight">Pausa. A vontade passa.</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">
              Você não precisa obedecer. Ela sobe, atinge um pico e desce em poucos minutos. Vamos atravessar juntos.
            </p>
            {why && (
              <blockquote className="mx-auto mt-5 max-w-sm rounded-2xl bg-surface p-4 text-left ring-1 ring-surface-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Seu porquê</p>
                <p className="mt-1 font-medium">{why}</p>
              </blockquote>
            )}
            <p className="mt-6 text-sm font-medium text-muted">O que está por trás agora?</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {URGE_TRIGGERS.map((c) => (
                <Chip key={c} active={cause === c} onClick={() => setCause(cause === c ? "" : c)}>{c}</Chip>
              ))}
            </div>
            <Button variant="primary" className="mt-8 w-full" onClick={() => setStep("breath")}>Respirar 5 vezes</Button>
          </div>
        )}

        {step === "breath" && (
          <div className="animate-pop-in">
            <Breath onDone={() => setStep("water")} />
            <div className="mt-6 text-center"><Button variant="ghost" onClick={() => setStep("water")}>Pular</Button></div>
          </div>
        )}

        {step === "water" && (
          <div className="animate-pop-in text-center">
            <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-accent"><GlassWater size={26} /></span>
            <h2 className="text-2xl font-bold tracking-tight">Agora, um copo d&apos;água</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">Levante, vá até a cozinha e beba devagar. O corpo em movimento quebra o piloto automático.</p>
            <Button variant="primary" className="mt-8 w-full" onClick={() => setStep("move")}>Bebi</Button>
          </div>
        )}

        {step === "move" && (
          <div className="animate-pop-in text-center">
            <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-accent"><Footprints size={26} /></span>
            <h2 className="text-2xl font-bold tracking-tight">Troque o estímulo</h2>
            {walkEnd == null ? (
              <>
                <p className="mx-auto mt-2 max-w-sm text-muted">Escolha uma saída. Não precisa ser produtivo: é só não abrir o feed.</p>
                {suggestion && (
                  <div className="mt-5 flex items-center gap-3 rounded-2xl bg-surface p-3 text-left ring-1 ring-surface-2">
                    <p className="min-w-0 flex-1 text-sm">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-muted">Sugestão</span>
                      <span className="font-medium">{suggestion}</span>
                    </p>
                    {menu.length > 1 && <Button size="sm" onClick={another}>Outra</Button>}
                  </div>
                )}
                <div className="mt-4 grid gap-2.5">
                  <Button variant="primary" onClick={() => { setNow(Date.now()); setWalkEnd(Date.now() + 5 * 60_000); }}>
                    <Footprints size={18} /> Volta de 5 minutos (com timer)
                  </Button>
                  <Button onClick={() => setStep("result")}><BookOpen size={18} /> Ler uma página de um livro</Button>
                  <Button onClick={() => { onWrite(); }}><PenLine size={18} /> Escrever o que estou sentindo</Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-muted">Celular no bolso. Olhe em volta.</p>
                <p className="mt-6 text-6xl font-bold tabular-nums">{mmss(walkEnd - now)}</p>
                <div className="mt-6"><Button variant="ghost" onClick={() => { setWalkEnd(null); setStep("result"); }}>Já voltei</Button></div>
              </>
            )}
          </div>
        )}

        {step === "result" && (
          <div className="animate-pop-in text-center">
            <h2 className="text-2xl font-bold tracking-tight">E a vontade?</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">Seja honesto. Registrar ajuda a perceber seus gatilhos.</p>
            <div className="mt-8 grid gap-2.5">
              <Button variant="primary" onClick={() => finish("venceu")}>Passou. Venci essa.</Button>
              <Button onClick={() => finish("cedeu")}>Ainda vou usar o celular</Button>
            </div>
          </div>
        )}

        {(step === "won" || step === "lost") && (
          <div className="animate-pop-in text-center">
            <span className={cx("mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl", step === "won" ? "bg-accent text-bg" : "bg-surface-2 text-accent")}>
              {step === "won" ? <Trophy size={30} /> : <Wind size={28} />}
            </span>
            <h2 className="text-2xl font-bold tracking-tight">{step === "won" ? "Mais uma trilha aberta no cérebro" : "Tudo bem. Use com intenção."}</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">
              {step === "won"
                ? "Cada vontade vencida fortalece o caminho novo. Fica mais fácil a cada vez."
                : "Decida antes de abrir: o que vai fazer e por quanto tempo. Depois feche e volte. Você não é fraco: o sistema foi feito para viciar."}
            </p>
            <Button variant="primary" className="mt-8 w-full" onClick={onClose}>Fechar</Button>
          </div>
        )}
      </div>
    </Overlay>
  );
}
