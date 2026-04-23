import {
  addDays,
  eachDayOfInterval,
  endOfDay,
  format,
  isSameDay,
  isWithinInterval,
  parse,
  startOfDay,
  startOfWeek,
  subDays,
} from "date-fns";

export function toDayString(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

/**
 * "Today" in a timezone as YYYY-MM-dd
 */
export function getTodayYmdInTz(tz: string): string {
  try {
    const s = new Date().toLocaleDateString("en-CA", { timeZone: tz || "UTC" });
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  } catch {
    // ignore
  }
  return format(new Date(), "yyyy-MM-dd");
}

export function ymdToUtcDate(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
}

export function addDaysYmd(ymd: string, n: number): string {
  return toDayString(addDays(ymdToUtcDate(ymd), n));
}

export function subDaysYmd(ymd: string, n: number): string {
  return toDayString(subDays(ymdToUtcDate(ymd), n));
}

export { addDays, eachDayOfInterval, endOfDay, format, isSameDay, isWithinInterval, parse, startOfDay, startOfWeek, subDays };
