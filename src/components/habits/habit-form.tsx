"use client";

import { HabitFrequency } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PRESETS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

export function HabitForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("🎯");
  const [color, setColor] = useState(PRESETS[0]!);
  const [frequency, setFrequency] = useState<HabitFrequency>("DAILY");
  const [weeklyDay, setWeeklyDay] = useState(1);
  const [customDays, setCustomDays] = useState<number[]>([1, 3, 5]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggleDay = (d: number) => {
    setCustomDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const body: Record<string, unknown> = {
      name,
      icon,
      color,
      frequency,
    };
    if (frequency === "WEEKLY") body.weeklyDay = weeklyDay;
    if (frequency === "CUSTOM") body.customDays = customDays;
    const r = await fetch("/api/habits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setLoading(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setErr(typeof j.error === "string" ? j.error : "Could not save");
      return;
    }
    router.push("/app/habits");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-4 max-w-md">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
        <input
          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-base"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={200}
          placeholder="Morning run"
        />
      </div>
      <div className="flex gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium text-slate-700 mb-1">Icon (emoji)</label>
          <input
            className="w-full border border-slate-200 rounded-xl px-3 py-2"
            value={icon}
            onChange={(e) => setIcon(e.target.value.slice(0, 8))}
            maxLength={8}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Color</label>
          <div className="flex flex-wrap gap-1">
            {PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                className={`h-9 w-9 rounded-lg border-2 ${color === c ? "border-slate-900" : "border-transparent"}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Frequency</label>
        <select
          className="w-full border border-slate-200 rounded-xl px-3 py-2"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
        >
          <option value="DAILY">Daily</option>
          <option value="WEEKLY">Weekly (one day)</option>
          <option value="CUSTOM">Custom weekdays</option>
        </select>
      </div>
      {frequency === "WEEKLY" && (
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Day of week</label>
          <select
            className="w-full border border-slate-200 rounded-xl px-3 py-2"
            value={weeklyDay}
            onChange={(e) => setWeeklyDay(Number(e.target.value))}
          >
            {DAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </div>
      )}
      {frequency === "CUSTOM" && (
        <div>
          <p className="text-sm text-slate-600 mb-2">Pick days</p>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d, i) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(i)}
                className={`px-3 py-1 rounded-lg text-sm border ${
                  customDays.includes(i) ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button
        type="submit"
        disabled={loading || (frequency === "CUSTOM" && customDays.length === 0)}
        className="w-full py-3 rounded-xl bg-slate-900 text-white font-medium disabled:opacity-50"
      >
        {loading ? "Saving…" : "Create habit"}
      </button>
    </form>
  );
}
