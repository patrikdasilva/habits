import { listJournal } from "@/lib/repo/detox";
import { today as getToday } from "@/lib/date";
import { JournalList } from "@/components/detox/JournalList";

export const metadata = { title: "Escritas" };

export default async function DiarioPage() {
  const entries = await listJournal(200);
  return <JournalList entries={entries} today={getToday()} />;
}
