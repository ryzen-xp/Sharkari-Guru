"use client";

import { BookmarkIcon, BriefcaseIcon, HomeIcon, SearchIcon, TrophyIcon } from "@/components/shared/Icons";
import { useApp } from "@/components/providers/AppProvider";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", key: "home" as const, Icon: HomeIcon },
  { href: "/jobs", key: "jobs" as const, Icon: BriefcaseIcon },
  { href: "/results", key: "results" as const, Icon: TrophyIcon },
  { href: "/saved", key: "saved" as const, Icon: BookmarkIcon },
  { href: "/search", key: "search" as const, Icon: SearchIcon },
];

export function MobileNav() {
  const { t } = useApp();
  const pathname = usePathname();
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-navy-100 bg-white/95 px-2 py-1.5 backdrop-blur md:hidden dark:border-navy-800 dark:bg-navy-950/95"
      aria-label="Mobile"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ href, key, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium ${
                  active ? "text-saffron-600 dark:text-saffron-400" : "text-navy-500 dark:text-navy-200"
                }`}
              >
                <Icon size={20} />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
