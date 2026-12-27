import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Application experts — Coming soon" };

export default function ExpertsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <section className="surface p-6 text-center sm:p-10">
        <span className="inline-flex rounded-full bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-700 dark:bg-saffron-500/15 dark:text-saffron-300">Coming soon</span>
        <h1 className="mt-5 text-2xl font-bold text-navy-900 sm:text-3xl dark:text-white">Application experts</h1>
        <p className="mt-3 text-sm leading-7 text-navy-600 dark:text-navy-200">Expert help with applications is not available yet. You can still view notices and apply through their official links.</p>
        <Link href="/jobs" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white dark:bg-saffron-600">Browse latest jobs</Link>
      </section>
    </div>
  );
}
