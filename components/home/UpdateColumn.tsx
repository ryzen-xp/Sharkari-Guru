"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProvider";
import type { MessageKey } from "@/data/i18n";

/** Shared layout for local notices and sourced portal updates. */
export function UpdateColumn({ titleKey, icon, href, action, children, footer, id }: {
  titleKey: MessageKey;
  icon: ReactNode;
  href?: string;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  id?: string;
}) {
  const { t } = useApp();
  return (
    <section id={id} aria-label={t(titleKey)} className="surface flex h-full min-w-0 flex-col overflow-hidden p-4 sm:p-5">
      <div className="flex min-w-0 items-center gap-3 border-b border-navy-100 pb-4 dark:border-navy-800">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700 dark:bg-navy-800 dark:text-navy-100">{icon}</span>
        <h2 className="mr-auto min-w-0 text-base font-bold leading-snug text-navy-900 dark:text-white">{t(titleKey)}</h2>
        {href ? <Link href={href} className="inline-flex min-h-11 shrink-0 items-center text-xs font-semibold text-saffron-700 hover:underline dark:text-saffron-400">{t("viewAll")}</Link> : action}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
      {footer ? <div className="mt-4 border-t border-navy-100 pt-3 dark:border-navy-800">{footer}</div> : null}
    </section>
  );
}
