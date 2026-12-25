import { api } from "@/api";
import { firstAvailable, slotGrid, startOfDay } from "@/lib/availability";

/** The first free time from tomorrow on, found with the app's own calendar rules. */
export async function firstSlot(masterId: string, durationMin: number): Promise<Date> {
  const today = startOfDay(new Date());
  const diary = await api.getDiary(masterId, today);
  const days = slotGrid({ rules: diary, busy: diary.busy, durationMin, from: today, now: new Date() });
  return (firstAvailable(days.slice(1)) ?? firstAvailable(days))!.start;
}
