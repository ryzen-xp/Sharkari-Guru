"use client";

import Link from "next/link";
import { useApp } from "@/components/providers/AppProvider";
import { AlertIcon } from "@/components/shared/Icons";

export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const { t } = useApp();
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <div role="alert" className="surface p-8 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-700"><AlertIcon size={26} /></span>
        <h1 className="mt-5 text-2xl font-bold">{t("errorTitle")}</h1>
        <p className="mt-3 text-sm text-navy-500 dark:text-navy-200">{t("errorHint")}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button onClick={retry} className="min-h-11 rounded-xl bg-saffron-600 px-5 text-sm font-semibold text-white hover:bg-saffron-700">{t("retry")}</button>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-xl border border-navy-200 px-5 text-sm font-semibold dark:border-navy-700">{t("backHome")}</Link>
        </div>
      </div>
    </div>
  );
}
