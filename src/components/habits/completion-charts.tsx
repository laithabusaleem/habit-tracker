"use client";

import { addWeeks, endOfMonth, format, startOfMonth, startOfWeek, subMonths, subWeeks } from "date-fns";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toDayString } from "@/lib/date-utils";

type Log = { day: Date };
type Mode = "weekly" | "monthly";

export function CompletionCharts({ logs, color }: { logs: Log[]; color: string }) {
  const [mode, setMode] = useState<Mode>("weekly");

  const data = useMemo(() => {
    const set = new Set<string>();
    for (const l of logs) set.add(toDayString(l.day));
    const now = new Date();
    if (mode === "weekly") {
      const out: { label: string; n: number }[] = [];
      for (let i = 11; i >= 0; i--) {
        const wStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
        const wEnd = addWeeks(wStart, 1);
        let n = 0;
        for (const d of set) {
          const x = new Date(d + "T12:00:00Z");
          if (x >= wStart && x < wEnd) n++;
        }
        out.push({ label: format(wStart, "MMM d"), n });
      }
      return out;
    }
    const out: { label: string; n: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const mStart = startOfMonth(subMonths(now, i));
      const mEnd = endOfMonth(mStart);
      let n = 0;
      for (const d of set) {
        const x = new Date(d + "T12:00:00Z");
        if (x >= mStart && x <= mEnd) n++;
      }
      out.push({ label: format(mStart, "MMM yyyy"), n });
    }
    return out;
  }, [logs, mode]);

  return (
    <div className="space-y-2">
      <div className="flex gap-2 text-sm">
        <button
          type="button"
          className={`px-3 py-1 rounded-lg ${mode === "weekly" ? "bg-slate-900 text-white" : "bg-slate-100"}`}
          onClick={() => setMode("weekly")}
        >
          Weekly (12 wk)
        </button>
        <button
          type="button"
          className={`px-3 py-1 rounded-lg ${mode === "monthly" ? "bg-slate-900 text-white" : "bg-slate-100"}`}
          onClick={() => setMode("monthly")}
        >
          Monthly (6 mo)
        </button>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis dataKey="label" fontSize={10} tickLine={false} />
            <YAxis allowDecimals={false} width={24} fontSize={10} />
            <Tooltip contentStyle={{ borderRadius: 8 }} />
            <Legend />
            <Bar name="Completions" dataKey="n" fill={color} radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
