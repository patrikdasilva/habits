import { nowTime, today as getToday } from "@/lib/date";
import { detoxOverview } from "@/lib/repo/detox";
import { getPhoneSetup } from "@/lib/repo/intent";
import { taskViewsForDate } from "@/lib/repo/tasks";
import { FocoView } from "@/components/detox/FocoView";

export const metadata = { title: "Foco" };

export default async function FocoPage({ searchParams }: { searchParams: Promise<{ sos?: string | string[] }> }) {
  const today = getToday();
  const sp = await searchParams;
  const [o, tasks, phone] = await Promise.all([detoxOverview(today), taskViewsForDate(today, today), getPhoneSetup()]);
  const suggestions = [...tasks.overdue, ...tasks.day].filter((t) => !t.done && !t.skipped).map((t) => t.title);
  return (
    <FocoView
      key={today}
      today={today}
      now={nowTime()}
      {...o}
      suggestions={[...new Set(suggestions)]}
      openSos={sp.sos === "1"}
      phoneSetupDone={phone.length}
    />
  );
}
