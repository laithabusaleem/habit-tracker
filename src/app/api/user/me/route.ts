import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const patchZ = z.object({
  timezone: z.string().min(1).max(120).optional(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
});

export async function GET() {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: u.id },
    select: { id: true, name: true, email: true, image: true, timezone: true, reminderTime: true },
  });
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const p = patchZ.safeParse(body);
  if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 });
  const data: { timezone?: string; reminderTime?: string | null } = {};
  if (p.data.timezone != null) data.timezone = p.data.timezone;
  if (p.data.reminderTime !== undefined) data.reminderTime = p.data.reminderTime;
  const user = await prisma.user.update({
    where: { id: u.id },
    data,
    select: { id: true, timezone: true, reminderTime: true },
  });
  return NextResponse.json({ user });
}
