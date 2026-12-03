import { nowTime, today as getToday } from "@/lib/date";
import { detoxOverview } from "@/lib/repo/detox";
import { taskViewsForDate } from "@/lib/repo/tasks";
import { FocoView } from "@/components/detox/FocoView";

export const metadata = { title: "Foco" };

export default async function FocoPage() {
  const today = getToday();
  const [o, tasks] = await Promise.all([detoxOverview(today), taskViewsForDate(today, today)]);
  const suggestions = [...tasks.overdue, ...tasks.day].filter((t) => !t.done && !t.skipped).map((t) => t.title);
  return <FocoView key={today} today={today} now={nowTime()} {...o} suggestions={[...new Set(suggestions)]} />;
}
