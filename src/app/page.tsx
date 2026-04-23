import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { SignInPanel } from "@/components/auth/sign-in-panel";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const s = await getServerSession(authOptions);
  if (s) redirect("/app/today");
  return (
    <div className="min-h-dvh flex flex-col px-4 pt-safe pb-8 max-w-md mx-auto">
      <div className="flex-1 flex flex-col justify-center gap-8 py-12">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Habits</h1>
          <p className="mt-2 text-slate-600 text-base leading-relaxed">
            Create routines, see streaks, and stay consistent with a weekly heatmap, charts, and gentle reminders.
          </p>
        </div>
        <SignInPanel
          showGitHub={!!process.env.GITHUB_ID}
          showGoogle={!!process.env.GOOGLE_CLIENT_ID}
        />
        <p className="text-center text-sm text-slate-500">
          By continuing you agree to store your data with this app&rsquo;s database.
        </p>
        <p className="text-center text-sm text-slate-500">
          <Link href="https://github.com" className="text-indigo-600">
            Open source
          </Link>{" "}
          stack: Next.js, Prisma, NextAuth.
        </p>
      </div>
    </div>
  );
}
