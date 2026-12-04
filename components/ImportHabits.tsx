"use client";
import { Upload } from "lucide-react";
import { useState } from "react";
import { importHabits } from "@/lib/actions/import";
import { Card } from "@/components/ui";

export function ImportHabits() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const pick = async (file: File) => {
    setBusy(true);
    const r = await importHabits(await file.text());
    setMsg(r.ok ? `${r.created} criados, ${r.skipped} já existiam.${r.warning ? ` ${r.warning}` : ""}` : r.error);
    setBusy(false);
  };
  return (
    <Card className="mt-2 flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-accent"><Upload size={19} /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Importar hábitos</p>
        <p className="text-sm text-muted" aria-live="polite">{msg || "Adiciona de um arquivo JSON, sem apagar nada."}</p>
      </div>
      <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-surface-2 px-4 text-[15px] font-semibold transition hover:brightness-125">
        {busy ? "..." : "Escolher"}
        <input type="file" accept=".json,application/json" className="sr-only" disabled={busy}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void pick(f); }} />
      </label>
    </Card>
  );
}
