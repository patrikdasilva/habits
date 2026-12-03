"use client";
import { ArrowLeft, NotebookPen, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { removeJournal } from "@/lib/actions/detox";
import { formatRelative } from "@/lib/date";
import { JOURNAL_KINDS, type JournalKind } from "@/lib/detox";
import type { JournalEntry } from "@/lib/repo/detox";
import { useUI } from "../Providers";
import { Button, Chip, EmptyState, IconButton, PageHeader } from "../ui";
import { JournalWriter } from "./JournalWriter";

export function JournalList({ entries, today }: { entries: JournalEntry[]; today: string }) {
  const { toast, confirm } = useUI();
  const [kind, setKind] = useState<JournalKind | null>(null);
  const [writing, setWriting] = useState(false);
  const [hidden, setHidden] = useState<Set<number>>(new Set());
  const list = entries.filter((e) => !hidden.has(e.id) && (kind === null || e.kind === kind));
  const groups: { date: string; items: JournalEntry[] }[] = [];
  for (const e of list) {
    const g = groups.at(-1);
    if (g?.date === e.date) g.items.push(e);
    else groups.push({ date: e.date, items: [e] });
  }

  async function del(e: JournalEntry) {
    if (!(await confirm({ title: "Apagar esta escrita?", confirmLabel: "Apagar", danger: true }))) return;
    setHidden((h) => new Set(h).add(e.id));
    const r = await removeJournal(e.id);
    if (!r.ok) {
      toast(r.error, "error");
      setHidden((h) => { const n = new Set(h); n.delete(e.id); return n; });
    }
  }

  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <Link href="/foco" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
        <ArrowLeft size={15} /> Foco
      </Link>
      <PageHeader title="Escritas" subtitle="Pensamentos que saíram da cabeça" right={<Button variant="primary" onClick={() => setWriting(true)}><NotebookPen size={17} /> Escrever</Button>} />
      <div className="hide-scroll -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Chip active={kind === null} onClick={() => setKind(null)}>Todas</Chip>
        {(Object.keys(JOURNAL_KINDS) as JournalKind[]).map((k) => (
          <Chip key={k} active={kind === k} onClick={() => setKind(kind === k ? null : k)}>{JOURNAL_KINDS[k].label}</Chip>
        ))}
      </div>
      {groups.length === 0 ? (
        <EmptyState icon={<NotebookPen size={22} />} title="Nada escrito ainda" text="Quando a ansiedade apertar, escreva por 15 minutos. Sem filtro." action={<Button onClick={() => setWriting(true)}>Escrever agora</Button>} />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.date}>
              <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.08em] text-muted">{formatRelative(g.date, today)}</h2>
              <div className="space-y-2.5">
                {g.items.map((e) => (
                  <article key={e.id} className="rounded-2xl bg-surface p-4 ring-1 ring-surface-2/60">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-muted">
                        {JOURNAL_KINDS[e.kind]?.label ?? e.kind}{e.minutes ? ` · ${e.minutes} min` : ""}
                      </span>
                      <IconButton label="Apagar" onClick={() => del(e)} className="-my-2 -mr-2 size-9"><Trash2 size={16} /></IconButton>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{e.text}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {writing && <JournalWriter onClose={() => setWriting(false)} />}
    </div>
  );
}
