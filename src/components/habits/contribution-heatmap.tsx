"use client";

import { addDays, format, startOfWeek, subDays } from "date-fns";
import { useMemo } from "react";
import { toDayString } from "@/lib/date-utils";

const GAP = 2;
const W = 11;
const H = 11;

type Props = {
  logs: { day: Date }[];
  color: string;
  days: number; // 365
};

export function ContributionHeatmap({ logs, color, days }: Props) {
  const { start, weekCols, grid } = useMemo(() => {
    const end = new Date();
    const startDate = startOfWeek(subDays(end, days - 1), { weekStartsOn: 0 });
    const ymd = (d: Date) => toDayString(d);
    const done = new Set<string>();
    for (const l of logs) done.add(ymd(l.day));
    const daysArr: { ymd: string; v: boolean }[] = [];
    for (let i = 0; i < days; i++) {
      const d = addDays(startDate, i);
      const y = ymd(d);
      daysArr.push({ ymd: y, v: done.has(y) });
    }
    const nWeeks = Math.ceil(days / 7);
    const m: (typeof daysArr[0] | null)[][] = [];
    for (let dow = 0; dow < 7; dow++) {
      const row: (typeof daysArr[0] | null)[] = [];
      for (let w = 0; w < nWeeks; w++) {
        const i = w * 7 + dow;
        row.push(i < daysArr.length ? daysArr[i]! : null);
      }
      m.push(row);
    }
    return { start: startDate, weekCols: nWeeks, grid: m };
  }, [logs, days]);

  return (
    <div className="w-full overflow-x-auto pb-1">
      <p className="text-xs text-slate-500 mb-2">Last {days} days</p>
      <div className="inline-flex flex-col" style={{ gap: GAP }}>
        {grid.map((row, ri) => (
          <div key={ri} className="flex" style={{ gap: GAP }}>
            {row.map((c, ci) => {
              if (!c) {
                return <span key={`e-${ri}-${ci}`} style={{ width: W, height: H }} className="inline-block shrink-0" />;
              }
              return (
                <span
                  key={c.ymd}
                  title={c.ymd + (c.v ? " — done" : " — off")}
                  className="inline-block shrink-0 rounded-sm border border-slate-100/60"
                  style={{
                    width: W,
                    height: H,
                    background: c.v ? color : "rgb(241 245 249)",
                    opacity: c.v ? 0.85 : 0.4,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-400 mt-2">
        {format(start, "MMM d, yyyy")} – {format(new Date(), "MMM d, yyyy")} · {weekCols} weeks
      </p>
    </div>
  );
}
