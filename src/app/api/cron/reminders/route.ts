import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getTodayYmdInTz, ymdToUtcDate } from "@/lib/date-utils";
import { isDueYmdForHabit } from "@/lib/habit-due";
import { prisma } from "@/lib/db";

function localHourMinute(tz: string, d: Date): { h: number; m: number } {
  const s = d.toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false });
  const [h, m] = s.split(":").map((x) => Number(x));
  return { h: h ?? 0, m: m ?? 0 };
}

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

/**
 * Vercel Cron or external: GET with Authorization: Bearer CRON_SECRET
 * Runs hourly; sends reminders to users where local "now" hour+minute matches habit reminder.
 */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  const ok =
    secret &&
    (auth === `Bearer ${secret}` || new URL(req.url).searchParams.get("secret") === secret);
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!resend || !process.env.RESEND_FROM) {
    return NextResponse.json({ ok: true, skipped: "RESEND not configured" });
  }

  const now = new Date();

  const users = await prisma.user.findMany({
    where: { email: { not: null } },
    include: {
      habits: {
        where: { archivedAt: null, includeInRem: true },
      },
    },
  });

  let sent = 0;
  for (const u of users) {
    if (!u.email) continue;
    const tz = u.timezone || "UTC";
    const todayYmd = getTodayYmdInTz(tz);
    const tStr = u.reminderTime;
    const { h: curH, m: curM } = localHourMinute(tz, now);
    for (const h of u.habits) {
      const effectiveTime = h.reminderTime || tStr;
      if (!effectiveTime) continue;
      const [hh, mm] = effectiveTime.split(":").map(Number);
      if (Number.isNaN(hh) || Number.isNaN(mm)) continue;
      if (curH !== hh || curM < mm || curM > mm + 9) continue;
      if (!isDueYmdForHabit(todayYmd, h)) continue;
      const dayDate = ymdToUtcDate(todayYmd);
      const done = await prisma.habitLog.findFirst({
        where: { habitId: h.id, day: dayDate },
      });
      if (done) continue;
      await resend.emails.send({
        from: process.env.RESEND_FROM!,
        to: u.email,
        subject: `Reminder: ${h.name}`,
        text: `Do not forget your habit "${h.name}" today (${todayYmd}).\n\nOpen the app: ${process.env.NEXTAUTH_URL || ""}/app/today`,
      });
      sent++;
    }
  }
  return NextResponse.json({ ok: true, sent });
}
