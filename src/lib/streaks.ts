import type { Habit } from "@prisma/client";
import { addDays, startOfISOWeek, subWeeks } from "date-fns";
import { addDaysYmd, getTodayYmdInTz, subDaysYmd, toDayString, ymdToUtcDate } from "./date-utils";
import { isDueYmd } from "./habit-due";

function toYmd(d: Date): string {
  return toDayString(d);
}

function logSet(logs: { day: Date }[]): Set<string> {
  const s = new Set<string>();
  for (const l of logs) s.add(toYmd(l.day));
  return s;
}

function getCustomFromHabit(h: { customDays: unknown } | null | undefined): number[] {
  if (!h || h.customDays == null) return [];
  const arr = h.customDays as unknown;
  if (Array.isArray(arr)) {
    return arr.map(Number).filter((n) => !Number.isNaN(n) && n >= 0 && n <= 6);
  }
  return [];
}

/**
 * DAILY: consecutive calendar days with a log. Current: back from today, else from yesterday.
 * WEEKLY: at least one log per ISO week, consecutive weeks.
 * CUSTOM: consecutive due days (from the due calendar) with a log.
 */
export function computeStreaks(
  h: Pick<Habit, "frequency" | "weeklyDay" | "customDays">,
  logs: { day: Date }[],
  userTz: string
): { current: number; longest: number } {
  const set = logSet(logs);
  const custom = getCustomFromHabit(h);
  if (h.frequency === "DAILY") {
    return dailyStreaks(set, userTz);
  }
  if (h.frequency === "WEEKLY" && h.weeklyDay != null) {
    return weeklyStreaks(logs, userTz);
  }
  if (h.frequency === "CUSTOM" && custom.length) {
    return customStreaks(h, custom, set, userTz);
  }
  return { current: 0, longest: 0 };
}

function dailyStreaks(set: Set<string>, tz: string): { current: number; longest: number } {
  if (set.size === 0) return { current: 0, longest: 0 };
  const sorted = [...set].sort();
  let longBest = 0;
  let r = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (addDaysYmd(sorted[i - 1]!, 1) === sorted[i]) {
      r++;
    } else {
      longBest = Math.max(longBest, r);
      r = 1;
    }
  }
  longBest = Math.max(longBest, r);

  const today = getTodayYmdInTz(tz);
  let current = 0;
  if (set.has(today)) {
    for (let d = today; set.has(d); d = subDaysYmd(d, 1)) {
      current++;
    }
  } else {
    const yd = subDaysYmd(today, 1);
    if (set.has(yd)) {
      for (let d = yd; set.has(d); d = subDaysYmd(d, 1)) {
        current++;
      }
    }
  }

  return { current, longest: longBest };
}

function weekStreakFromMondays(mondays: Date[]): { current: number; longest: number } {
  if (mondays.length === 0) return { current: 0, longest: 0 };
  const mondaySet = new Set(
    mondays.map((d) => startOfISOWeek(d).getTime())
  );
  const sorted = [...mondaySet].sort((a, b) => a - b).map((t) => new Date(t));
  let longBest = 0;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const daysDiff = (sorted[i]!.getTime() - sorted[i - 1]!.getTime()) / (24 * 60 * 60 * 1000);
    if (daysDiff >= 6 && daysDiff <= 8) {
      run++;
    } else {
      longBest = Math.max(longBest, run);
      run = 1;
    }
  }
  longBest = Math.max(longBest, run);

  const thisM = startOfISOWeek(new Date()).getTime();
  const lastM = startOfISOWeek(subWeeks(new Date(), 1)).getTime();
  let current = 0;
  if (mondaySet.has(thisM)) {
    for (let t: number = thisM; mondaySet.has(t); t = startOfISOWeek(subWeeks(new Date(t), 1)).getTime()) {
      current++;
    }
  } else if (mondaySet.has(lastM)) {
    for (let t: number = lastM; mondaySet.has(t); t = startOfISOWeek(subWeeks(new Date(t), 1)).getTime()) {
      current++;
    }
  }
  return { current, longest: longBest };
}

function weeklyStreaks(
  logs: { day: Date }[],
  _tz: string
): { current: number; longest: number } {
  if (logs.length === 0) return { current: 0, longest: 0 };
  return weekStreakFromMondays(logs.map((l) => l.day));
}

function customStreaks(
  h: Pick<Habit, "frequency" | "weeklyDay" | "customDays">,
  custom: number[],
  set: Set<string>,
  userTz: string
): { current: number; longest: number } {
  const today = getTodayYmdInTz(userTz);
  const days: string[] = [];
  let d = ymdToUtcDate(today);
  for (let i = 0; i < 800; i++) {
    const y = toYmd(d);
    if (isDueYmd(y, h.frequency, h.weeklyDay, custom)) {
      days.push(y);
    }
    d = addDays(d, -1);
  }
  days.reverse();

  if (days.length === 0) return { current: 0, longest: 0 };

  let longBest = 0;
  let r = 0;
  for (const y of days) {
    if (set.has(y)) {
      r++;
      longBest = Math.max(longBest, r);
    } else {
      r = 0;
    }
  }

  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (set.has(days[i]!)) {
      current++;
    } else {
      break;
    }
  }
  return { current, longest: longBest };
}
