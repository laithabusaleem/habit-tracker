import { NextResponse } from "next/server";
import { z } from "zod";
import { ymdToUtcDate } from "@/lib/date-utils";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { computeStreaks } from "@/lib/streaks";

const bodyZ = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completed: z.boolean(),
});

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const p = bodyZ.safeParse(body);
  if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 });

  const habit = await prisma.habit.findFirst({
    where: { id: params.id, userId: u.id, archivedAt: null },
  });
  if (!habit) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const day = ymdToUtcDate(p.data.day);
  if (p.data.completed) {
    await prisma.habitLog.upsert({
      where: { habitId_day: { habitId: habit.id, day } },
      create: { habitId: habit.id, day },
      update: {},
    });
  } else {
    await prisma.habitLog.deleteMany({ where: { habitId: habit.id, day } });
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  const logs = await prisma.habitLog.findMany({ where: { habitId: habit.id } });
  const streaks = computeStreaks(habit, logs, user.timezone);

  return NextResponse.json({
    ok: true,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
  });
}
