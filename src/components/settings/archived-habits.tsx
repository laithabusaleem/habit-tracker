"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Habit, HabitLog } from "@prisma/client";

type H = Habit & {
  logs: HabitLog[];
  currentStreak: number;
  longestStreak: number;
};

export function ArchivedHabits({ initial }: { initial: H[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);

  const restore = async (id: string) => {
    const r = await fetch(`/api/habits/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: false }),
    });
    if (r.ok) {
      setRows((x) => x.filter((h) => h.id !== id));
      router.refresh();
    }
  };

  if (rows.length === 0) {
    return <p className="text-slate-500 text-sm">No archived habits.</p>;
  }
  return (
    <ul className="space-y-2">
      {rows.map((h) => (
        <li key={h.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl">{h.icon}</span>
            <div className="min-w-0">
              <Link href={`/app/habits/${h.id}`} className="font-medium text-slate-900 block truncate">
                {h.name}
              </Link>
              <p className="text-xs text-slate-500">
                Streak {h.currentStreak} · {h.logs.length} check-ins
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void restore(h.id)}
            className="shrink-0 text-sm py-1.5 px-2 rounded-lg border border-slate-200"
          >
            Restore
          </button>
        </li>
      ))}
    </ul>
  );
}
