import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { HabitsClient } from "@/components/habits/habits-client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeStreaks } from "@/lib/streaks";

export default async function HabitsPage() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect("/");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: s.user.id } });
  const habits = await prisma.habit.findMany({
    where: { userId: s.user.id, archivedAt: null },
    orderBy: { sortOrder: "asc" },
    include: { logs: { orderBy: { day: "desc" } } },
  });
  const withStreaks = habits.map((h) => {
    const st = computeStreaks(h, h.logs, user.timezone);
    return { ...h, currentStreak: st.current, longestStreak: st.longest };
  });
  return (
    <div className="space-y-6 py-2">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Habits</h1>
        <Link
          href="/app/habits/new"
          className="shrink-0 py-2 px-3 rounded-xl bg-indigo-600 text-white text-sm font-medium"
        >
          + New
        </Link>
      </div>
      <HabitsClient initialHabits={withStreaks} />
    </div>
  );
}
