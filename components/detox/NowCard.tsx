"use client";
import { Coffee, Moon, MoonStar, Sun, Sunrise, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { nowTime } from "@/lib/date";
import { dayWindow, formatDuration, type DetoxConfig, type WindowMode } from "@/lib/detox";
import { cx } from "@/lib/cx";

const ICON: Record<WindowMode, LucideIcon> = { manha: Sunrise, dia: Sun, noite: MoonStar, dormir: Moon };

/** O que vale agora: primeira hora sem celular, dia com intenção, noite sem telas ou hora de dormir. */
export function NowCard({ cfg, initialNow, compact = false }: { cfg: Pick<DetoxConfig, "wake" | "sleep" | "coffee">; initialNow: string; compact?: boolean }) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    const id = setInterval(() => setNow(nowTime()), 20_000);
    return () => clearInterval(id);
  }, []);
  const w = dayWindow(cfg, now);
  const Icon = ICON[w.mode];
  const strong = w.mode !== "dia";

  if (compact)
    return (
      <span className="inline-flex items-center gap-1.5">
        <Icon size={14} className="text-accent" aria-hidden />
        {w.title} · {w.mode === "dia" ? `telas desligam às ${w.screensOff}` : `até ${w.until}`}
      </span>
    );

  return (
    <div className={cx("rounded-2xl p-4 ring-1", strong ? "bg-accent/15 ring-accent/40" : "bg-surface ring-surface-2/60")}>
      <div className="flex items-start gap-3">
        <span className={cx("flex size-11 shrink-0 items-center justify-center rounded-xl", strong ? "bg-accent text-bg" : "bg-surface-2 text-accent")}>
          <Icon size={22} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-semibold">{w.title}</p>
            <p className="shrink-0 text-xs text-muted tabular-nums">agora {now}</p>
          </div>
          <p className="mt-0.5 text-sm text-muted">{w.text}</p>
          <p className="mt-2 text-sm font-medium tabular-nums">
            {w.mode === "dia"
              ? `Telas desligam às ${w.screensOff} · em ${formatDuration(w.minutesLeft)}`
              : `Até ${w.until} · faltam ${formatDuration(w.minutesLeft)}`}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1", w.coffeeOk ? "bg-surface-2 text-text" : "bg-surface-2 text-muted")}>
          <Coffee size={12} aria-hidden />
          {w.coffeeOk ? `Café liberado até ${cfg.coffee}` : `Sem cafeína depois das ${cfg.coffee}`}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-muted">
          <Sunrise size={12} aria-hidden /> Celular só depois das {w.phoneFreeUntil}
        </span>
      </div>
    </div>
  );
}
