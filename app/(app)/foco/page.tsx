import { nowTime, today as getToday } from "@/lib/date";
import { detoxOverview } from "@/lib/repo/detox";
import { getMenu, prioritiesForDate } from "@/lib/repo/focus-extra";
import { taskViewsForDate } from "@/lib/repo/tasks";
import { FocoView } from "@/components/detox/FocoView";

export const metadata = { title: "Foco" };

export default async function FocoPage() {
  const today = getToday();
  const [o, tasks, menu, priorities] = await Promise.all([detoxOverview(today), taskViewsForDate(today, today), getMenu(), prioritiesForDate(today)]);
  const prio = priorities.filter((p) => !p.done).map((p) => p.text);
  const open = [...tasks.overdue, ...tasks.day].filter((t) => !t.done && !t.skipped).map((t) => t.title);
  const suggestions = [...prio, ...open];
  return <FocoView key={today} today={today} now={nowTime()} {...o} suggestions={[...new Set(suggestions)]} menu={menu} priorities={priorities} />;
}
