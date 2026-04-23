import { NextResponse } from "next/server";
import { format } from "date-fns";
import { toDayString } from "@/lib/date-utils";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export async function GET(req: Request) {
  const u = await getSessionUser();
  if (!u?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const habitId = searchParams.get("habitId");
  const allArchived = searchParams.get("includeArchived") === "1";
  const logs = await prisma.habitLog.findMany({
    where: {
      habit: {
        userId: u.id,
        ...(habitId ? { id: habitId } : {}),
        ...(!allArchived ? { archivedAt: null } : {}),
      },
    },
    include: { habit: { select: { name: true } } },
    orderBy: { day: "asc" },
  });
  const lines = [
    "habit,date,completed",
    ...logs.map(
      (l) =>
        `"${(l.habit.name ?? "").replace(/"/g, '""')}",${toDayString(l.day)},1`
    ),
  ];
  const body = lines.join("\n");
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="habits-${format(new Date(), "yyyyMMdd")}.csv"`,
    },
  });
}
