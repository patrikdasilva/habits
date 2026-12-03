import { isDate, nowTime, today as getToday } from "@/lib/date";
import { challengeState } from "@/lib/detox";
import { checksInRange, getDetoxConfig } from "@/lib/repo/detox";
import { listCategories } from "@/lib/repo/categories";
import { habitViewsForDate } from "@/lib/repo/habits";
import { taskViewsForDate } from "@/lib/repo/tasks";
import { TodayView } from "@/components/TodayView";

export const metadata = { title: "Hoje" };

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const today = getToday();
  const date = isDate(d) ? d : today;
  const [categories, habits, tasks, detoxCfg, checks] = await Promise.all([
    listCategories(),
    habitViewsForDate(date, today),
    taskViewsForDate(date, today),
    getDetoxConfig(),
    checksInRange(today, today),
  ]);
  const active = new Set(detoxCfg.rules);
  const detox = date === today
    ? { cfg: detoxCfg, state: challengeState(detoxCfg, today), doneToday: checks.filter((c) => active.has(c.rule)).length, now: nowTime(), date }
    : null;
  return <TodayView key={date} date={date} today={today} habits={habits} overdue={tasks.overdue} tasks={tasks.day} categories={categories} detox={detox} />;
}
