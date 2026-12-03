"use client";
import { Hourglass, NotebookPen, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { logFocus } from "@/lib/actions/detox";
import { useUI } from "../Providers";
import { Button, Chip } from "../ui";
import { chime, localNotify, mmss, Overlay, useWakeLock } from "./Overlay";

const LABEL = "Tédio de propósito";
const OPTIONS = [5, 10, 15];

/** Alguns minutos sem nenhum estímulo: só sentir, olhar pela janela ou caminhar. */
export function BoredomTimer({ onClose, onJournal }: { onClose: () => void; onJournal: () => void }) {
  const { toast } = useUI();
  const [minutes, setMinutes] = useState(10);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [done, setDone] = useState(false);
  useWakeLock(endAt != null);

  useEffect(() => {
    if (endAt == null) return;
    const id = setInterval(async () => {
      const n = Date.now();
      setNow(n);
      if (n >= endAt) {
        clearInterval(id);
        setEndAt(null);
        setDone(true);
        chime();
        void localNotify("Tédio de propósito concluído", `${minutes} min sem estímulo. Como foi?`);
        const r = await logFocus(minutes, LABEL, 0, true);
        if (!r.ok) toast(r.error, "error");
      }
    }, 250);
    return () => clearInterval(id);
  }, [endAt, minutes, toast]);

  function start() {
    const n = Date.now();
    setNow(n);
    setEndAt(n + minutes * 60_000);
  }

  return (
    <Overlay title="Tédio de propósito" onClose={onClose}>
      <div className="flex flex-1 flex-col justify-center py-6">
        {endAt != null ? (
          <div className="animate-fade-in text-center">
            <p className="text-7xl font-bold tabular-nums tracking-tight sm:text-8xl">{mmss(endAt - now)}</p>
            <p className="mx-auto mt-6 max-w-xs text-muted">Sem celular, sem fone, sem livro. Só esteja aqui.</p>
            <div className="mt-10">
              <Button variant="ghost" onClick={() => { setEndAt(null); }}>Parar</Button>
            </div>
          </div>
        ) : done ? (
          <div className="animate-pop-in text-center">
            <span className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-accent text-bg"><Hourglass size={30} /></span>
            <h2 className="text-2xl font-bold tracking-tight">{minutes} min sem estímulo</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">
              O que apareceu na sua cabeça quando não havia nada para ocupá-la? Uma ideia, uma preocupação, uma saudade? Vale anotar.
            </p>
            <div className="mt-8 grid gap-2.5">
              <Button variant="primary" onClick={onJournal}><NotebookPen size={18} /> Escrever sobre isso</Button>
              <Button variant="ghost" onClick={onClose}>Fechar</Button>
            </div>
          </div>
        ) : (
          <div className="animate-pop-in text-center">
            <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-accent"><Hourglass size={26} /></span>
            <h2 className="text-2xl font-bold tracking-tight">Tédio de propósito</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">
              Sem celular, sem fone, sem livro. Só sente, olhe pela janela ou caminhe. O cérebro reaprende a ficar sem estímulo.
            </p>
            <p className="mt-6 text-sm font-medium text-muted">Quanto tempo?</p>
            <div className="mt-2 flex justify-center gap-2">
              {OPTIONS.map((m) => (
                <Chip key={m} active={minutes === m} onClick={() => setMinutes(m)}>{m} min</Chip>
              ))}
            </div>
            <Button variant="primary" className="mt-8 w-full" onClick={start}><Play size={18} /> Começar {minutes} min</Button>
            <p className="mt-3 text-xs text-muted">Deixe o celular de lado, virado para baixo. A tela fica acesa só para o relógio.</p>
          </div>
        )}
      </div>
    </Overlay>
  );
}
