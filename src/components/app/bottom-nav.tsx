"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/app/today", label: "Today" },
  { href: "/app/habits", label: "Habits" },
  { href: "/app/settings", label: "Settings" },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200/80 bg-white/90 backdrop-blur-md pb-safe md:hidden">
      <ul className="max-w-lg mx-auto flex items-stretch justify-around text-xs font-medium text-slate-600">
        {links.map(({ href, label }) => {
          const active = path === href || (href !== "/app/today" && path.startsWith(href));
          return (
            <li key={href} className="flex-1 text-center">
              <Link
                className={`block py-3.5 min-h-[48px] flex items-center justify-center ${
                  active ? "text-indigo-600 font-semibold" : ""
                }`}
                href={href}
                prefetch
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
