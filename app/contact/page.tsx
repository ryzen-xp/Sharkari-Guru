"use client";

import { useApp } from "@/components/providers/AppProvider";

export default function ContactPage() {
  const { t } = useApp();
  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl dark:text-white">{t("contact")}</h1>
      <div className="surface mt-6 p-6">
        <span className="rounded-full bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-700 dark:bg-saffron-500/15 dark:text-saffron-300">Coming soon</span>
        <p className="mt-4 text-sm leading-7 text-navy-600 dark:text-navy-200">Contact messaging is not available yet. For questions about an application, please use the contact details on the official notification.</p>
      </div>
    </div>
  );
}
