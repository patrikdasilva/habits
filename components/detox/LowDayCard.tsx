"use client";
import { Check, Leaf } from "lucide-react";
import { startTransition, useOptimistic } from "react";
import { setLowDayDone } from "@/lib/actions/lowday";
import { LOW_DAY_ITEMS } from "@/lib/detox";
import { cx } from "@/lib/cx";
import { useUI } from "../Providers";
import { Card, ProgressBar } from "../ui";

/** Checklist do dia de baixo estímulo (aparece em /foco só no dia escolhido). */
export function LowDayCard({ today, done }: { today: string; done: string[] }) {
  const { toast } = useUI();
  const [items, patch] = useOptimistic(done, (s, p: { item: string; done: boolean }) =>
    p.done ? [...s.filter((i) => i !== p.item), p.item] : s.filter((i) => i !== p.item),
  );
  const set = new Set(items);

  function toggle(item: string) {
    const next = !set.has(item);
    startTransition(async () => {
      patch({ item, done: next });
      const r = await setLowDayDone(today, item, next);
      if (!r.ok) toast(r.error, "error");
    });
  }

  return (
    <Card className="ring-accent/40">
      <div className="mb-3 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-bg">
          <Leaf size={20} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Hoje é dia de baixo estímulo</p>
          <p className="text-sm text-muted">Um dia por semana para o cérebro descansar. Menos input, mais presença.</p>
        </div>
        <span className="text-xs text-muted tabular-nums">{set.size}/{LOW_DAY_ITEMS.length}</span>
      </div>
      <ProgressBar value={set.size / LOW_DAY_ITEMS.length} className="mb-3" />
      <ul className="flex flex-col gap-1.5">
        {LOW_DAY_ITEMS.map((it) => {
          const on = set.has(it.id);
          return (
            <li key={it.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(it.id)}
                className={cx(
                  "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-left ring-1 transition active:scale-[0.99]",
                  on ? "bg-accent/10 ring-accent/40" : "bg-surface-2/40 ring-transparent",
                )}
              >
                <span className={cx("flex size-6 shrink-0 items-center justify-center rounded-md transition", on ? "bg-accent text-bg" : "bg-surface-2 text-transparent")}>
                  <Check size={15} aria-hidden />
                </span>
                <span className={cx("text-sm font-medium", on && "text-muted line-through")}>{it.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
