import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { computeStreaks } from "@/lib/streaks";

export async function GET() {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  const habits = await prisma.habit.findMany({
    where: { userId: u.id, archivedAt: { not: null } },
    orderBy: { updatedAt: "desc" },
    include: { logs: { orderBy: { day: "desc" } } },
  });
  return NextResponse.json({
    habits: habits.map((h) => {
      const s = computeStreaks(h, h.logs, user.timezone);
      return { ...h, currentStreak: s.current, longestStreak: s.longest };
    }),
  });
}
