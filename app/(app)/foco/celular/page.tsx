import { addDays, today as getToday } from "@/lib/date";
import { summarizeOpens } from "@/lib/intent";
import { getDetoxConfig } from "@/lib/repo/detox";
import { appOpensInRange, getPhoneSetup } from "@/lib/repo/intent";
import { PhoneSetup } from "@/components/detox/PhoneSetup";

export const metadata = { title: "Arrume o celular" };

export default async function CelularPage() {
  const t = getToday();
  const [cfg, done, opens] = await Promise.all([getDetoxConfig(), getPhoneSetup(), appOpensInRange(addDays(t, -6), t)]);
  return <PhoneSetup initialDone={done} wake={cfg.wake} sleep={cfg.sleep} stats={summarizeOpens(opens)} />;
}
