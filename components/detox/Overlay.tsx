"use client";
import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { IconButton } from "../ui";

/** Tela cheia e silenciosa (sem navegação) para as ferramentas de foco. */
export function Overlay({ title, onClose, children, closeLabel = "Fechar" }: { title: string; onClose: () => void; children: ReactNode; closeLabel?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[55] flex animate-fade-in flex-col bg-bg" role="dialog" aria-modal="true" aria-label={title}>
      <div className="mx-auto flex w-full max-w-xl shrink-0 items-center justify-between gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <p className="text-sm font-semibold text-muted">{title}</p>
        <IconButton label={closeLabel} onClick={onClose} className="-mr-2">
          <X size={22} />
        </IconButton>
      </div>
      <div className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col overflow-y-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
    </div>
  );
}

/** Bipe curto via Web Audio (sem arquivo). */
export function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.28].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = i ? 880 : 660;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.9);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 1);
    });
    setTimeout(() => ctx.close().catch(() => null), 1600);
  } catch {
    /* sem áudio */
  }
  navigator.vibrate?.([200, 100, 200]);
}

/** Notificação local (se o usuário já permitiu), útil quando a tela está em outro app. */
export async function localNotify(title: string, body: string, url = "/foco") {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, tag: "foco", icon: "/icons/icon-192.png", badge: "/icons/badge-96.png", data: { url } });
    else new Notification(title, { body });
  } catch {
    /* ignora */
  }
}

/** Mantém a tela acesa enquanto `on` (quando o navegador suporta). */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const get = () =>
      navigator.wakeLock
        .request("screen")
        .then((l) => {
          if (cancelled) l.release().catch(() => null);
          else lock = l;
        })
        .catch(() => null);
    void get();
    const onVis = () => document.visibilityState === "visible" && !cancelled && void get();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => null);
    };
  }, [on]);
}

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
