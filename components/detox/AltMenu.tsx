"use client";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { saveMenu } from "@/lib/actions/focus-extra";
import { useUI } from "../Providers";
import { Button, Card, Input, SectionTitle } from "../ui";

const MAX_ITEMS = 30;
const MAX_LEN = 60;

/** Lista editável de alternativas saudáveis ao celular. */
export function AltMenu({ initial }: { initial: string[] }) {
  const { toast } = useUI();
  const [items, setItems] = useState(initial);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  async function persist(next: string[], prev: string[]) {
    setItems(next);
    setBusy(true);
    const r = await saveMenu(next);
    setBusy(false);
    if (!r.ok) {
      setItems(prev);
      toast(r.error, "error");
    }
  }

  function add() {
    const t = draft.trim().replace(/\s+/g, " ").slice(0, MAX_LEN);
    if (!t) return;
    if (items.some((i) => i.toLowerCase() === t.toLowerCase())) {
      toast("Essa alternativa já está na lista", "info");
      return;
    }
    if (items.length >= MAX_ITEMS) {
      toast(`Máximo de ${MAX_ITEMS} alternativas`, "info");
      return;
    }
    setDraft("");
    void persist([...items, t], items);
  }

  function remove(i: number) {
    if (items.length <= 1) {
      toast("Deixe ao menos uma alternativa", "info");
      return;
    }
    void persist(items.filter((_, j) => j !== i), items);
  }

  return (
    <section>
      <SectionTitle right={<span className="text-xs text-muted tabular-nums">{items.length}/{MAX_ITEMS}</span>}>Em vez do celular</SectionTitle>
      <Card>
        <p className="mb-3 text-sm text-muted">
          Coisas pequenas que dão prazer de verdade. O SOS sorteia uma delas quando bater a vontade. Deixe a lista com a sua cara.
        </p>
        <ul className="flex flex-wrap gap-2">
          {items.map((it, i) => (
            <li key={it} className="flex min-h-9 items-center gap-1 rounded-full bg-surface-2 py-1 pl-3.5 pr-1 text-sm">
              <span className="min-w-0">{it}</span>
              <button
                type="button"
                onClick={() => remove(i)}
                disabled={busy}
                aria-label={`Remover: ${it}`}
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition hover:text-text active:scale-90 disabled:opacity-40"
              >
                <X size={15} />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Nova alternativa"
            aria-label="Nova alternativa ao celular"
            maxLength={MAX_LEN}
          />
          <Button type="submit" disabled={busy || !draft.trim()} aria-label="Adicionar alternativa"><Plus size={18} /></Button>
        </form>
      </Card>
    </section>
  );
}
