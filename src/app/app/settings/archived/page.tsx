import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { ArchivedHabits } from "@/components/settings/archived-habits";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeStreaks } from "@/lib/streaks";

export const dynamic = "force-dynamic";

export default async function ArchivedPage() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect("/");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: s.user.id } });
  const habits = await prisma.habit.findMany({
    where: { userId: s.user.id, archivedAt: { not: null } },
    orderBy: { updatedAt: "desc" },
    include: { logs: true },
  });
  const list = habits.map((h) => {
    const st = computeStreaks(h, h.logs, user.timezone);
    return { ...h, currentStreak: st.current, longestStreak: st.longest };
  });
  return (
    <div className="space-y-4 py-2">
      <Link href="/app/settings" className="text-sm text-indigo-600">
        ← Settings
      </Link>
      <h1 className="text-2xl font-semibold">Archived</h1>
      <ArchivedHabits initial={list} />
    </div>
  );
}
