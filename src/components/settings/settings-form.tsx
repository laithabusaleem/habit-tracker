"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  user: { timezone: string; reminderTime: string | null; email: string | null };
  timezones: string[];
};

export function SettingsForm({ user, timezones }: Props) {
  const router = useRouter();
  const [timezone, setTimezone] = useState(user.timezone);
  const [reminderTime, setReminderTime] = useState(user.reminderTime || "09:00");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const r = await fetch("/api/user/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ timezone, reminderTime }),
    });
    setSaving(false);
    if (r.ok) {
      setMessage("Saved");
      router.refresh();
    } else {
      setMessage("Could not save");
    }
  };

  return (
    <div className="space-y-8 max-w-md">
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Timezone</label>
          <select
            className="w-full border border-slate-200 rounded-xl px-3 py-2"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Default reminder time (24h)</label>
          <input
            type="time"
            className="w-full border border-slate-200 rounded-xl px-3 py-2"
            value={reminderTime}
            onChange={(e) => setReminderTime(e.target.value)}
          />
          <p className="text-xs text-slate-500 mt-1">Used by habits without their own time. Reminders are sent by the cron job (hourly) when the server matches your local time window.</p>
        </div>
        {user.email && (
          <p className="text-sm text-slate-600">
            Signed in as <strong>{user.email}</strong>
          </p>
        )}
        {message && <p className="text-sm text-emerald-700">{message}</p>}
        <button type="submit" disabled={saving} className="w-full py-3 rounded-xl bg-slate-900 text-white font-medium">
          {saving ? "Saving…" : "Save"}
        </button>
      </form>

      <div className="border-t border-slate-200 pt-6">
        <a href="/app/settings/archived" className="text-sm text-indigo-600 font-medium">
          Archived habits
        </a>
        <h2 className="text-sm font-semibold text-slate-800 mt-6">Data</h2>
        <p className="text-sm text-slate-600 mt-1">Download all check-ins (non-archived habits) as CSV.</p>
        <a
          href="/api/export"
          className="mt-2 inline-block py-2 px-4 rounded-xl border border-slate-200 text-sm font-medium"
        >
          Export all (CSV)
        </a>
        <p className="text-sm text-slate-600 mt-4">Include archived habits: </p>
        <a
          href="/api/export?includeArchived=1"
          className="mt-1 inline-block py-2 px-4 rounded-xl border border-slate-200 text-sm font-medium"
        >
          Export with archived
        </a>
      </div>
    </div>
  );
}
