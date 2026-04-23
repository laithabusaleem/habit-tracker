import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const bodyZ = z.object({
  order: z.array(z.object({ id: z.string(), sortOrder: z.number().int() })),
});

export async function POST(req: Request) {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const p = bodyZ.safeParse(body);
  if (!p.success) return NextResponse.json({ error: p.error.flatten() }, { status: 400 });
  await prisma.$transaction(
    p.data.order.map((o) =>
      prisma.habit.updateMany({
        where: { id: o.id, userId: u.id },
        data: { sortOrder: o.sortOrder },
      })
    )
  );
  return NextResponse.json({ ok: true });
}
