import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { HabitForm } from "@/components/habits/habit-form";
import { authOptions } from "@/lib/auth";

export default async function NewHabitPage() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) redirect("/");
  return (
    <div className="space-y-6 py-2">
      <div className="flex items-center gap-2">
        <Link href="/app/habits" className="text-sm text-indigo-600">
          ← Back
        </Link>
      </div>
      <h1 className="text-2xl font-semibold text-slate-900">New habit</h1>
      <HabitForm />
    </div>
  );
}
