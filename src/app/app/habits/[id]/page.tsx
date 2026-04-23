import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import { HabitDetail } from "@/components/habits/habit-detail";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeStreaks } from "@/lib/streaks";

export default async function HabitDetailPage({ params }: { params: { id: string } }) {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect("/");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: s.user.id } });
  const h = await prisma.habit.findFirst({
    where: { id: params.id, userId: s.user.id },
    include: { logs: { orderBy: { day: "asc" } } },
  });
  if (!h) notFound();
  const st = computeStreaks(h, h.logs, user.timezone);
  const habit = { ...h, currentStreak: st.current, longestStreak: st.longest };
  return (
    <div className="space-y-6 py-2">
      <Link href="/app/habits" className="text-sm text-indigo-600">
        ← Habits
      </Link>
      <HabitDetail habit={habit} />
    </div>
  );
}
