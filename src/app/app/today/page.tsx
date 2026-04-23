import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { TodayCheckin } from "@/components/habits/today-checkin";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeStreaks } from "@/lib/streaks";

export default async function TodayPage() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect("/");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: s.user.id } });
  const habits = await prisma.habit.findMany({
    where: { userId: s.user.id, archivedAt: null },
    orderBy: { sortOrder: "asc" },
    include: { logs: true },
  });
  const withStreaks = habits.map((h) => {
    const st = computeStreaks(h, h.logs, user.timezone);
    return { ...h, currentStreak: st.current, longestStreak: st.longest };
  });
  return <TodayCheckin initialHabits={withStreaks} initialTimezone={user.timezone} />;
}
