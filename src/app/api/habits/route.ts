import { HabitFrequency } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { computeStreaks } from "@/lib/streaks";

const create = z.object({
  name: z.string().min(1).max(200),
  icon: z.string().max(8).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  frequency: z.nativeEnum(HabitFrequency),
  weeklyDay: z.number().int().min(0).max(6).nullable().optional(),
  customDays: z.array(z.number().int().min(0).max(6)).optional(),
});

export async function GET() {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: u.id },
    include: {
      habits: {
        where: { archivedAt: null },
        orderBy: { sortOrder: "asc" },
        include: { logs: { orderBy: { day: "desc" } } },
      },
    },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  const withStreaks = user.habits.map((h) => {
    const s = computeStreaks(h, h.logs, user.timezone);
    return { ...h, currentStreak: s.current, longestStreak: s.longest };
  });
  return NextResponse.json({ habits: withStreaks, timezone: user.timezone, reminderTime: user.reminderTime });
}

export async function POST(req: Request) {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const p = create.safeParse(body);
  if (!p.success) {
    return NextResponse.json({ error: p.error.flatten() }, { status: 400 });
  }
  const max = await prisma.habit.aggregate({ where: { userId: u.id, archivedAt: null }, _max: { sortOrder: true } });
  const nextOrder = (max._max.sortOrder ?? -1) + 1;
  const d = p.data;
  if (d.frequency === "WEEKLY" && d.weeklyDay == null) {
    return NextResponse.json({ error: "weeklyDay required for WEEKLY" }, { status: 400 });
  }
  if (d.frequency === "CUSTOM" && (!d.customDays || d.customDays.length === 0)) {
    return NextResponse.json({ error: "customDays required for CUSTOM" }, { status: 400 });
  }
  const h = await prisma.habit.create({
    data: {
      userId: u.id,
      name: d.name,
      icon: d.icon ?? "🎯",
      color: d.color,
      frequency: d.frequency,
      weeklyDay: d.frequency === "WEEKLY" ? d.weeklyDay ?? 0 : null,
      customDays: d.frequency === "CUSTOM" ? d.customDays! : undefined,
      sortOrder: nextOrder,
    },
    include: { logs: true },
  });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  const s = computeStreaks(h, h.logs, user.timezone);
  return NextResponse.json({ habit: { ...h, currentStreak: s.current, longestStreak: s.longest } });
}
