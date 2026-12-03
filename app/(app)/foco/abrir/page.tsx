import { friendlyApp, normalizeApp } from "@/lib/intent";
import { IntentGate } from "@/components/detox/IntentGate";

export const metadata = { title: "Pra quê?" };

export default async function AbrirPage({ searchParams }: { searchParams: Promise<{ app?: string | string[] }> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.app) ? sp.app[0] : sp.app;
  const app = normalizeApp(raw) || "app";
  return <IntentGate app={app} name={friendlyApp(app)} />;
}
