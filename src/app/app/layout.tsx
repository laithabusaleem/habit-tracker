import { BottomNav } from "@/components/app/bottom-nav";
import { SignOutButton } from "@/components/app/sign-out-button";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col max-w-lg mx-auto w-full">
      <header className="sticky top-0 z-40 flex items-center justify-between gap-2 px-4 py-3 pt-safe border-b border-slate-100 bg-white/85 backdrop-blur">
        <span className="font-semibold text-slate-900">Habits</span>
        <SignOutButton />
      </header>
      <main className="flex-1 px-4 pb-28">{children}</main>
      <BottomNav />
    </div>
  );
}
