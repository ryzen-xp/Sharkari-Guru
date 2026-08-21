"use client";

import { useApp } from "@/components/providers/AppProvider";
import Image from "next/image";
import Link from "next/link";

export function Logo({ compact = false }: { compact?: boolean }) {
  const { t } = useApp();
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={`${t("brand")} home`}>
      <Image
        src="/icon.png"
        alt=""
        width={813}
        height={540}
        priority
        className={compact ? "h-10 w-auto object-contain sm:h-11" : "h-14 w-auto object-contain"}
      />
      <span className={compact ? "hidden min-[380px]:block" : "block"}>
        <span className="block text-base font-bold leading-none tracking-tight text-navy-900 dark:text-white sm:text-lg">
          {t("brand")}
        </span>
        <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-saffron-600 dark:text-saffron-400">
          {t("tagline")}
        </span>
      </span>
    </Link>
  );
}
