import { HabitFrequency } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { computeStreaks } from "@/lib/streaks";

const patch = z.object({
  name: z.string().min(1).max(200).optional(),
  icon: z.string().max(8).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  frequency: z.nativeEnum(HabitFrequency).optional(),
  weeklyDay: z.number().int().min(0).max(6).nullable().optional(),
  customDays: z.array(z.number().int().min(0).max(6)).optional().nullable(),
  archived: z.boolean().optional(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  includeInRem: z.boolean().optional(),
});

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  const h = await prisma.habit.findFirst({
    where: { id: params.id, userId: u.id },
    include: { logs: { orderBy: { day: "asc" } } },
  });
  if (!h) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const s = computeStreaks(h, h.logs, user.timezone);
  return NextResponse.json({ habit: { ...h, currentStreak: s.current, longestStreak: s.longest } });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const p = patch.safeParse(body);
  if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 });
  const existing = await prisma.habit.findFirst({ where: { id: params.id, userId: u.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const d = p.data;
  const updated = await prisma.habit.update({
    where: { id: existing.id },
    data: {
      name: d.name,
      icon: d.icon,
      color: d.color,
      frequency: d.frequency,
      weeklyDay: d.weeklyDay,
      customDays: d.customDays === null ? null : d.customDays,
      archivedAt: d.archived === true ? new Date() : d.archived === false ? null : undefined,
      reminderTime: d.reminderTime,
      includeInRem: d.includeInRem,
    },
    include: { logs: true },
  });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  const s = computeStreaks(updated, updated.logs, user.timezone);
  return NextResponse.json({ habit: { ...updated, currentStreak: s.current, longestStreak: s.longest } });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const h = await prisma.habit.findFirst({ where: { id: params.id, userId: u.id } });
  if (!h) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.habit.delete({ where: { id: h.id } });
  return NextResponse.json({ ok: true });
}
