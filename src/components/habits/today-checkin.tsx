"use client";

import { useCallback, useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { format } from "date-fns";
import { flushQueue, enqueueCheckin, listPending } from "@/lib/offline-queue";
import { getTodayYmdInTz } from "@/lib/date-utils";
import { isDueYmdForHabit } from "@/lib/habit-due";
import type { HabitWithMeta } from "./types";
import { SortableHabitList } from "./sortable-habit-list";

const MILESTONES = [7, 30, 100, 365];

type Props = {
  initialHabits: HabitWithMeta[];
  initialTimezone: string;
};

export function TodayCheckin({ initialHabits, initialTimezone }: Props) {
  const [habits, setHabits] = useState<HabitWithMeta[]>(initialHabits);
  const [tz, setTz] = useState(initialTimezone);
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(true);

  const todayYmd = getTodayYmdInTz(tz);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/habits");
    if (r.ok) {
      const d = (await r.json()) as { habits: HabitWithMeta[]; timezone: string };
      setHabits(d.habits);
      setTz(d.timezone);
    }
  }, []);

  useEffect(() => {
    setOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    setPending(listPending().length);
  }, [habits]);

  useEffect(() => {
    if (!online) return;
    void (async () => {
      const n = await flushQueue(async (item) => {
        const res = await fetch(`/api/habits/${item.habitId}/log`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ day: item.day, completed: item.completed }),
        });
        return res.ok;
      });
      if (n > 0) {
        setPending(listPending().length);
        void refresh();
      }
    })();
  }, [online, refresh]);

  const isDoneToday = (h: HabitWithMeta) => {
    if (!isDueYmdForHabit(todayYmd, h)) return true;
    return h.logs.some((l) => format(l.day, "yyyy-MM-dd") === todayYmd);
  };

  const toggle = async (h: HabitWithMeta) => {
    if (!isDueYmdForHabit(todayYmd, h)) return;
    const was = isDoneToday(h);
    const next = !was;
    const prevStreak = h.currentStreak;

    if (!navigator.onLine) {
      enqueueCheckin({ habitId: h.id, day: todayYmd, completed: next });
      setPending(listPending().length);
      return;
    }

    const res = await fetch(`/api/habits/${h.id}/log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ day: todayYmd, completed: next }),
    });
    if (res.ok) {
      const data = (await res.json()) as { currentStreak: number; longestStreak: number };
      setHabits((list) =>
        list.map((x) => {
          if (x.id !== h.id) return x;
          const ymd = todayYmd;
          let logs = [...x.logs];
          if (next) {
            if (!logs.some((l) => format(l.day, "yyyy-MM-dd") === ymd)) {
              logs = [...logs, { id: "tmp", habitId: h.id, day: new Date(ymd + "T12:00:00Z") } as (typeof x.logs)[0]];
            }
          } else {
            logs = logs.filter((l) => format(l.day, "yyyy-MM-dd") !== ymd);
          }
          return {
            ...x,
            logs,
            currentStreak: data.currentStreak,
            longestStreak: data.longestStreak,
          };
        })
      );
      if (next && data.currentStreak > prevStreak && MILESTONES.includes(data.currentStreak)) {
        void confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
      }
    }
  };

  const due = habits.filter((h) => isDueYmdForHabit(todayYmd, h));

  return (
    <div className="space-y-6 py-2">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Today</h1>
        <p className="text-slate-500 text-sm mt-1">{format(new Date(todayYmd + "T12:00:00Z"), "EEEE, MMM d, yyyy")}</p>
        {!online && (
          <p className="mt-2 text-amber-900 bg-amber-50 rounded-lg px-3 py-2 text-sm border border-amber-100">
            Offline: new check-ins are saved on this device and sync when you reconnect.
          </p>
        )}
        {pending > 0 && (
          <p className="mt-2 text-slate-600 text-sm">{pending} check-in(s) pending sync.</p>
        )}
      </div>
      {due.length === 0 && (
        <p className="text-slate-500 text-sm">Nothing due today. Add a habit or check back on the next scheduled day.</p>
      )}
      <SortableHabitList habits={due} isDone={isDoneToday} onToggle={toggle} onReorder={refresh} />
    </div>
  );
}
