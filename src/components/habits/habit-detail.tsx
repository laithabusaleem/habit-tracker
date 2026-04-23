"use client";

import type { Habit, HabitLog } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CompletionCharts } from "./completion-charts";
import { ContributionHeatmap } from "./contribution-heatmap";

type H = Habit & {
  logs: HabitLog[];
  currentStreak: number;
  longestStreak: number;
};

export function HabitDetail({ habit }: { habit: H }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const archive = async () => {
    if (!confirm("Archive this habit? You can export history from Settings.")) return;
    setLoading(true);
    const r = await fetch(`/api/habits/${habit.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: true }),
    });
    setLoading(false);
    if (r.ok) {
      router.push("/app/habits");
      router.refresh();
    }
  };

  const exportCsv = () => {
    window.open(`/api/export?habitId=${habit.id}`, "_blank");
  };

  const [reminderTime, setReminderTime] = useState(
    habit.reminderTime || ""
  );
  const [inRem, setInRem] = useState(habit.includeInRem);

  const saveRem = async () => {
    setLoading(true);
    await fetch(`/api/habits/${habit.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reminderTime: reminderTime || null,
        includeInRem: inRem,
      }),
    });
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <span className="text-4xl">{habit.icon}</span>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-semibold text-slate-900">{habit.name}</h1>
          <p className="text-sm text-slate-500 mt-1">
            Streak {habit.currentStreak} · Best {habit.longestStreak}
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm space-y-2">
        <h2 className="text-sm font-semibold text-slate-800">Reminders (email via Resend + cron)</h2>
        <p className="text-xs text-slate-500">Uses your default time from Settings if left blank.</p>
        <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
          <input
            type="time"
            className="border border-slate-200 rounded-lg px-2 py-1 text-sm"
            value={reminderTime}
            onChange={(e) => setReminderTime(e.target.value)}
            placeholder="09:00"
          />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={inRem} onChange={(e) => setInRem(e.target.checked)} />
            Include in reminders
          </label>
          <button
            type="button"
            onClick={saveRem}
            disabled={loading}
            className="text-sm py-1.5 px-3 rounded-lg bg-slate-900 text-white"
          >
            Save
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-800 mb-3">Contribution</h2>
        <ContributionHeatmap logs={habit.logs} color={habit.color} days={365} />
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-800 mb-3">Completion</h2>
        <CompletionCharts logs={habit.logs} color={habit.color} />
      </section>

      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={exportCsv}
          className="py-2 px-4 rounded-xl border border-slate-200 text-sm font-medium"
        >
          Export CSV
        </button>
        <button
          type="button"
          onClick={archive}
          disabled={loading}
          className="py-2 px-4 rounded-xl border border-red-200 text-red-700 text-sm font-medium"
        >
          Archive
        </button>
      </div>
    </div>
  );
}
