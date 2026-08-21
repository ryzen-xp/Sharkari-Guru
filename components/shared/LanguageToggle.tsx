"use client";

import { useApp } from "@/components/providers/AppProvider";

export function LanguageToggle() {
  const { t, toggleLang } = useApp();
  return (
    <button
      type="button"
      onClick={toggleLang}
      className="rounded-full border border-navy-200 px-3 py-1.5 text-sm font-medium text-navy-800 transition hover:border-saffron-400 hover:text-saffron-600 dark:border-navy-600 dark:text-navy-50 dark:hover:border-saffron-400"
    >
      {t("language")}
    </button>
  );
}
