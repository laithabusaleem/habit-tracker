import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SettingsForm } from "@/components/settings/settings-form";

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export default async function SettingsPage() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect("/");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: s.user.id } });
  return (
    <div className="space-y-6 py-2">
      <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
      <SettingsForm
        user={{ timezone: user.timezone, reminderTime: user.reminderTime, email: user.email }}
        timezones={TIMEZONES}
      />
    </div>
  );
}
