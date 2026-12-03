"use client";
import { Check } from "lucide-react";
import { useState } from "react";
import { savePriority, setPriorityDone } from "@/lib/actions/focus-extra";
import { cx } from "@/lib/cx";
import { useUI } from "../Providers";
import { Card, Input, SectionTitle } from "../ui";

export interface PriorityItem {
  pos: number;
  text: string;
  done: number;
}

/** As 3 coisas que fazem o dia valer. Salva ao sair do campo ou com Enter. */
export function Priorities({ today, initial }: { today: string; initial: PriorityItem[] }) {
  const { toast } = useUI();
  const [rows, setRows] = useState(() =>
    [0, 1, 2].map((pos) => {
      const p = initial.find((i) => i.pos === pos);
      return { text: p?.text ?? "", saved: p?.text ?? "", done: !!p?.done };
    }),
  );

  const patch = (pos: number, v: Partial<(typeof rows)[number]>) => setRows((r) => r.map((x, i) => (i === pos ? { ...x, ...v } : x)));

  async function commit(pos: number) {
    const row = rows[pos];
    const text = row.text.trim().replace(/\s+/g, " ");
    if (text === row.saved) {
      if (text !== row.text) patch(pos, { text });
      return;
    }
    const prev = { text: row.saved, saved: row.saved, done: row.done };
    patch(pos, { text, saved: text, done: false });
    const r = await savePriority(today, pos, text);
    if (!r.ok) {
      patch(pos, prev);
      toast(r.error, "error");
    }
  }

  async function toggle(pos: number) {
    const row = rows[pos];
    if (!row.saved) return;
    const done = !row.done;
    patch(pos, { done });
    const r = await setPriorityDone(today, pos, done);
    if (!r.ok) {
      patch(pos, { done: !done });
      toast(r.error, "error");
    }
  }

  const doneCount = rows.filter((r) => r.saved && r.done).length;

  return (
    <section>
      <SectionTitle right={<span className="text-xs text-muted tabular-nums">{doneCount}/3</span>}>As 3 coisas que fazem o dia valer</SectionTitle>
      <Card>
        <p className="mb-3 text-sm text-muted">Escolha de manhã, antes do celular.</p>
        <ul className="flex flex-col gap-2">
          {rows.map((row, pos) => (
            <li key={pos} className="flex items-center gap-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={row.done}
                aria-label={`Prioridade ${pos + 1} concluída`}
                disabled={!row.saved}
                onClick={() => toggle(pos)}
                className={cx(
                  "flex size-11 shrink-0 items-center justify-center rounded-xl transition active:scale-95 disabled:opacity-40",
                  row.done ? "bg-accent text-bg" : "bg-surface-2 text-muted",
                )}
              >
                {row.done ? <Check size={20} /> : <span className="text-sm font-bold tabular-nums">{pos + 1}</span>}
              </button>
              <Input
                value={row.text}
                onChange={(e) => patch(pos, { text: e.target.value })}
                onBlur={() => void commit(pos)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                placeholder={["A mais importante", "A segunda", "A terceira"][pos]}
                aria-label={`Prioridade ${pos + 1}`}
                maxLength={120}
                className={cx(row.done && "text-muted line-through")}
              />
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
