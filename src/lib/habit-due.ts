import { Habit, HabitFrequency, HabitLog } from "@prisma/client";
import { ymdToUtcDate, addDaysYmd, getTodayYmdInTz } from "./date-utils";

export type HabitWithLogs = Habit & { logs: Pick<HabitLog, "day">[] };

function getCustomDays(h: Habit): number[] {
  if (!h.customDays || h.customDays === null) return [];
  const arr = h.customDays as unknown;
  if (Array.isArray(arr)) {
    return arr.map((n) => Number(n)).filter((n) => !Number.isNaN(n) && n >= 0 && n <= 6);
  }
  return [];
}

/**
 * @param d YYYY-MM-DD
 */
export function isDueOnDate(h: Habit, d: string, tz: string): boolean {
  const day = ymdToUtcDate(d);
  const dow = day.getUTCDay(); // use UTC to match ymd; we're storing calendar ymd
  if (h.archivedAt) return false;
  if (h.frequency === "DAILY") return true;
  if (h.frequency === "WEEKLY") {
    if (h.weeklyDay == null) return false;
    return dow === h.weeklyDay;
  }
  if (h.frequency === "CUSTOM") {
    const custom = getCustomDays(h);
    return custom.length > 0 && custom.includes(dow);
  }
  return false;
}

/**
 * YYYY-MM-DD due dates from `startYmd` to `endYmd` inclusive
 */
export function getDueYmdsInRange(
  h: Habit,
  startYmd: string,
  endYmd: string
): string[] {
  const out: string[] = [];
  let cur = startYmd;
  while (cur <= endYmd) {
    if (isDueOnDate(h, cur, "UTC")) out.push(cur);
    if (cur >= endYmd) break;
    cur = addDaysYmd(cur, 1);
  }
  return out;
}

/**
 * @param ymd "yyyy-MM-dd"
 * @param freq frequency
 * @param weeklyDay 0-6
 * @param customDays 0-6
 */
export function isDueYmd(
  ymd: string,
  freq: HabitFrequency,
  weeklyDay: number | null,
  customDays: number[] | null
): boolean {
  const d = ymdToUtcDate(ymd);
  const dow = d.getUTCDay();
  if (freq === "DAILY") return true;
  if (freq === "WEEKLY" && weeklyDay != null) return dow === weeklyDay;
  if (freq === "CUSTOM" && customDays && customDays.length) {
    return customDays.map(Number).includes(dow);
  }
  return false;
}

/**
 * @param d Date in local reference — use UTC ymd of `d` for consistency with logs
 */
export function isDueYmdForHabit(ymd: string, h: Habit): boolean {
  const custom = h.frequency === "CUSTOM" ? getCustomDays(h) : null;
  return isDueYmd(ymd, h.frequency, h.weeklyDay, custom);
}

export function isTodayDue(h: Habit, tz: string): boolean {
  const today = getTodayYmdInTz(tz);
  return isDueYmdForHabit(today, h) && !h.archivedAt;
}
