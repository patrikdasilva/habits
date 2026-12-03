"use client";
import { Flame, Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { saveJournal } from "@/lib/actions/detox";
import { JOURNAL_KINDS, type JournalKind } from "@/lib/detox";
import { useUI } from "../Providers";
import { Button, ProgressBar, Segmented } from "../ui";
import { mmss, Overlay } from "./Overlay";

const KEY = "foco-escrita-rascunho-v1";
const GOAL = 15 * 60_000;

export function JournalWriter({ initialKind = "livre", onClose }: { initialKind?: JournalKind; onClose: () => void }) {
  const { toast, confirm } = useUI();
  const [kind, setKind] = useState<JournalKind>(initialKind);
  const [text, setText] = useState("");
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  // rascunho local: não perde o texto se fechar sem querer
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d?.text) {
        setText(d.text);
        if (d.kind in JOURNAL_KINDS) setKind(d.kind);
      }
    } catch {
      /* ignora */
    }
  }, []);
  useEffect(() => {
    try {
      if (text) localStorage.setItem(KEY, JSON.stringify({ kind, text }));
      else localStorage.removeItem(KEY);
    } catch {
      /* ignora */
    }
  }, [kind, text]);
  useEffect(() => {
    if (started == null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [started]);

  const elapsed = started == null ? 0 : now - started;
  const k = JOURNAL_KINDS[kind];

  function onType(v: string) {
    if (started == null && v.trim()) {
      setStarted(Date.now());
      setNow(Date.now());
    }
    setText(v);
  }

  function addPrompt(p: string) {
    const next = (text.trim() ? text.replace(/\s*$/, "\n\n") : "") + p + "\n";
    onType(next);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (el) {
        el.focus();
        el.setSelectionRange(next.length, next.length);
      }
    });
  }

  async function save() {
    setBusy(true);
    const r = await saveJournal(kind, text, Math.round(elapsed / 60_000));
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    localStorage.removeItem(KEY);
    toast("Escrita guardada", "success");
    onClose();
  }

  async function burn() {
    const ok = await confirm({
      title: "Descartar sem guardar?",
      text: "O texto some. Às vezes só botar pra fora já basta.",
      confirmLabel: "Descartar",
      danger: true,
    });
    if (!ok) return;
    localStorage.removeItem(KEY);
    setText("");
    toast("Pronto. Cabeça mais leve.", "success");
    onClose();
  }

  return (
    <Overlay title="Escrita livre" onClose={onClose}>
      <div className="flex flex-1 flex-col gap-4 pt-2">
        <Segmented<JournalKind>
          value={kind}
          onChange={setKind}
          options={(Object.keys(JOURNAL_KINDS) as JournalKind[]).map((key) => ({ value: key, label: JOURNAL_KINDS[key].label }))}
        />
        <p className="text-sm text-muted">{k.hint}</p>
        <div className="hide-scroll -mx-5 flex gap-2 overflow-x-auto px-5">
          {k.prompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => addPrompt(p)}
              className="shrink-0 rounded-full bg-surface px-3.5 py-2 text-sm text-muted ring-1 ring-surface-2 transition hover:text-text active:scale-95"
            >
              {p}
            </button>
          ))}
        </div>
        <textarea
          ref={ref}
          value={text}
          onChange={(e) => onType(e.target.value)}
          placeholder="Comece por qualquer lugar. Não precisa ser bonito nem fazer sentido."
          className="min-h-64 w-full flex-1 resize-none rounded-2xl bg-surface p-4 text-[17px] leading-relaxed text-text outline-none ring-1 ring-surface-2 placeholder:text-muted/50 focus:ring-accent"
          autoFocus
        />
        <div>
          <div className="mb-1.5 flex justify-between text-xs text-muted tabular-nums">
            <span>{started == null ? "O tempo começa quando você digitar" : `${mmss(elapsed)} escrevendo`}</span>
            <span>meta 15 min</span>
          </div>
          <ProgressBar value={elapsed / GOAL} />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Button onClick={burn} disabled={!text.trim()}><Flame size={17} /> Descartar</Button>
          <Button variant="primary" onClick={save} loading={busy} disabled={!text.trim()}><Save size={17} /> Guardar</Button>
        </div>
      </div>
    </Overlay>
  );
}
