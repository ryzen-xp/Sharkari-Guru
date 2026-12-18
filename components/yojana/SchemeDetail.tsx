"use client";

import Link from "next/link";
import { useApp } from "@/components/providers/AppProvider";
import { ArrowRightIcon, ExternalIcon, GrantIcon } from "@/components/shared/Icons";
import { ShareButtons } from "@/components/shared/ShareButtons";
import { DetailSection, DetailTable } from "@/components/post/DateTable";
import { formatDate } from "@/lib/filters";
import type { Scheme, SchemeSection } from "@/data/yojana";
import type { MessageKey } from "@/data/i18n";

const headings: Record<SchemeSection["id"], MessageKey> = {
  benefits: "schemeBenefits",
  eligibility: "eligibility",
  documents: "schemeDocuments",
  fees: "schemeFees",
  steps: "schemeHowFill",
  availability: "schemeAvailability",
};

export function SchemeDetail({ scheme }: { scheme: Scheme }) {
  const { lang, t } = useApp();
  const section = (id: SchemeSection["id"]) => scheme.sections.find((item) => item.id === id)!;
  const answer = (id: SchemeSection["id"]) => section(id).items.map((item) => item[lang]).join(" ");
  const faqs = [
    { q: t("schemeFaqEligible"), a: answer("eligibility") },
    { q: t("schemeFaqBenefit"), a: answer("benefits") },
    { q: t("schemeFaqFees"), a: answer("fees") },
    { q: t("schemeFaqAge"), a: scheme.age[lang] },
    { q: t("schemeFaqDocuments"), a: answer("documents") },
    { q: t("schemeFaqWhere"), a: scheme.applicationChannels[lang] },
    { q: t("schemeFaqWhen"), a: answer("availability") },
  ];

  function sourceLinks(ids: number[]) {
    return <p className="flex flex-wrap items-center gap-2 px-4 pb-3 text-xs text-navy-500 dark:text-navy-300">{t("schemeSources")}: {ids.map((index) => <a key={index} href={scheme.sources[index].href} target="_blank" rel="noopener noreferrer" aria-label={`${scheme.sources[index].title} ${t("opensNewTab")}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg bg-navy-50 font-semibold text-navy-700 hover:underline dark:bg-navy-800 dark:text-navy-100">[{index + 1}]</a>)}</p>;
  }

  function bullets(id: SchemeSection["id"]) {
    return <><ul className="list-disc space-y-2 py-4 pl-9 pr-4 text-sm leading-7 text-navy-800 marker:text-saffron-600 dark:text-navy-100">{section(id).items.map((item) => <li key={item.en}>{item[lang]}</li>)}</ul>{sourceLinks(section(id).sources)}</>;
  }

  return (
    <article className="mx-auto max-w-4xl px-3 py-6 sm:px-4 sm:py-10">
      <nav aria-label={t("schemeBreadcrumb")} className="flex flex-wrap items-center gap-2 text-sm text-navy-600 dark:text-navy-200">
        <Link href="/" className="hover:text-saffron-600">{t("home")}</Link><span aria-hidden="true">/</span><Link href="/yojana" className="hover:text-saffron-600">{t("latestYojana")}</Link>
      </nav>
      <header className="mt-5">
        <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{scheme.title[lang]}</h1>
        <p className="mt-3 text-xs text-navy-500 dark:text-navy-300">{t("schemeReviewed")}: <time dateTime={scheme.reviewedAt}>{formatDate(scheme.reviewedAt, lang)}</time></p>
        <p className="mt-4 text-sm leading-7 text-navy-700 sm:text-base dark:text-navy-100">{scheme.summary[lang]}</p>
        <div className="mt-4"><ShareButtons title={scheme.title[lang]} path={`/yojana/${scheme.slug}`} /></div>
      </header>

      <nav aria-label={t("schemeJumpTo")} className="my-6 flex flex-wrap gap-2">
        {[{ id: "short-details", label: t("shortDetails") }, { id: "eligibility", label: t("eligibility") }, { id: "documents", label: t("schemeDocuments") }, { id: "steps", label: t("schemeHowFill") }, { id: "important-links", label: t("importantLinks") }, { id: "faq", label: t("faq") }].map(({ id, label }) => <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center rounded-lg border border-navy-200 px-3 py-2 text-xs font-semibold text-navy-700 transition hover:bg-navy-50 dark:border-navy-700 dark:text-navy-100 dark:hover:bg-navy-800">{label}</a>)}
      </nav>

      <section id="short-details" aria-labelledby="short-details-title" className="overflow-hidden rounded-2xl border border-navy-200 bg-white dark:border-navy-700 dark:bg-navy-900">
        <div className="border-b border-navy-200 bg-navy-900 px-4 py-6 text-center text-white dark:border-navy-700">
          <h2 id="short-details-title" className="text-lg font-bold sm:text-xl">{scheme.title[lang]}</h2>
          <p className="mt-2 text-sm text-navy-100">{t("schemeShortDetails")}</p>
          <p className="mt-3 text-xs font-bold uppercase tracking-widest text-saffron-300">{t("brand")}</p>
        </div>
        <div className="grid divide-y divide-navy-200 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-navy-700">
          <section id="important-dates" aria-labelledby="important-dates-title">
            <h3 id="important-dates-title" className="border-b border-navy-100 bg-navy-50 px-4 py-3 text-sm font-bold text-navy-800 dark:border-navy-700 dark:bg-navy-800 dark:text-white">{t("importantDates")}</h3>
            <dl className="space-y-3 px-4 py-4 text-sm leading-6">
              <div><dt className="font-semibold">{t("schemeReviewed")}</dt><dd className="text-navy-600 dark:text-navy-200"><time dateTime={scheme.reviewedAt}>{formatDate(scheme.reviewedAt, lang)}</time></dd></div>
              <div><dt className="font-semibold">{t("schemeDeadline")}</dt><dd className="text-navy-600 dark:text-navy-200">{t("schemeDeadlineValue")}</dd></div>
            </dl>
          </section>
          <section id="fees" aria-labelledby="fees-title"><h3 id="fees-title" className="border-b border-navy-100 bg-navy-50 px-4 py-3 text-sm font-bold text-navy-800 dark:border-navy-700 dark:bg-navy-800 dark:text-white">{t("applicationFee")}</h3><p className="px-4 pt-4 text-sm font-bold text-saffron-700 dark:text-saffron-400">{scheme.feeSummary[lang]}</p>{bullets("fees")}</section>
        </div>
        <div className="border-t border-navy-200 dark:border-navy-700"><h3 className="bg-navy-50 px-4 py-3 text-center text-sm font-bold dark:bg-navy-800">{t("schemeAge")}</h3><p className="px-4 py-4 text-sm leading-7">{scheme.age[lang]}</p></div>
        <div className="border-t border-navy-200 dark:border-navy-700"><h3 className="bg-navy-50 px-4 py-3 text-center text-sm font-bold dark:bg-navy-800">{t("schemeBeneficiaries")}</h3><p className="px-4 py-4 text-center text-sm font-semibold leading-7">{scheme.beneficiaries[lang]}</p></div>
      </section>

      <div className="mt-5 space-y-5">
        <section id="benefits"><DetailSection title={`${scheme.title[lang]} · ${t("shortDetails")}`}><DetailTable rows={[{ label: t("schemeName"), value: scheme.title[lang] }, { label: t("schemeBeneficiaries"), value: scheme.beneficiaries[lang] }, { label: t("schemeBenefits"), value: scheme.benefit[lang], highlight: true }]} />{bullets("benefits")}</DetailSection></section>
        {(["eligibility", "documents"] as const).map((id) => <section key={id} id={id}><DetailSection title={`${scheme.title[lang]} · ${t(headings[id])}`}>{bullets(id)}</DetailSection></section>)}
        <section id="where-to-apply"><DetailSection title={t("schemeWhereApply")}><p className="p-4 text-sm leading-7 text-navy-800 dark:text-navy-100">{scheme.applicationChannels[lang]}</p>{sourceLinks(section("steps").sources)}</DetailSection></section>
        <section id="steps"><DetailSection title={`${t("schemeHowFill")} · ${scheme.title[lang]}`}><ol className="list-decimal space-y-3 py-4 pl-10 pr-4 text-sm leading-7 text-navy-800 marker:font-bold marker:text-saffron-600 dark:text-navy-100">{section("steps").items.map((item) => <li key={item.en}>{item[lang]}</li>)}</ol>{sourceLinks(section("steps").sources)}</DetailSection></section>
        <section id="availability"><DetailSection title={t("schemeAvailability")}>{bullets("availability")}</DetailSection></section>
        <section id="important-links" aria-labelledby="scheme-official-links">
          <div className="overflow-hidden rounded-2xl border border-navy-100 dark:border-navy-800">
            <h2 id="scheme-official-links" className="bg-navy-900 px-4 py-3 text-center text-sm font-bold uppercase tracking-wide text-white dark:bg-navy-800">{t("schemeUsefulLinks")}</h2>
            <table className="w-full table-fixed bg-white text-sm dark:bg-navy-900"><tbody>{[{ title: t("officialLink"), href: scheme.officialUrl }, ...scheme.sources].map((link, index) => <tr key={`${index}-${link.href}`} className="border-b border-navy-100 last:border-0 dark:border-navy-800"><th scope="row" className="w-[62%] break-words bg-navy-50 px-3 py-3 text-left font-medium leading-6 text-navy-800 sm:px-4 dark:bg-navy-800/40 dark:text-navy-100">{index > 0 ? `[${index}] ` : ""}{link.title}</th><td className="px-2 py-2 text-center sm:px-4"><a href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.title} ${t("opensNewTab")}`} className="inline-flex min-h-11 items-center justify-center gap-1.5 break-words text-xs font-bold text-saffron-700 hover:underline sm:text-sm dark:text-saffron-400">{t("clickHere")}<ExternalIcon size={14} className="shrink-0" /></a></td></tr>)}</tbody></table>
          </div>
        </section>
        <section id="faq"><DetailSection title={`${scheme.title[lang]} · ${t("faq")}`}><div className="divide-y divide-navy-100 dark:divide-navy-800">{faqs.map((faq) => <details key={faq.q} className="group px-4 py-3"><summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden"><span className="text-saffron-600">Q.</span><span className="flex-1">{faq.q}</span><span aria-hidden="true" className="text-lg text-navy-400 group-open:rotate-45">+</span></summary><p className="pb-2 pt-1 text-sm leading-7 text-navy-700 dark:text-navy-100"><strong>A. </strong>{faq.a}</p></details>)}</div></DetailSection></section>
      </div>
      <Link href="/yojana" className="mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-saffron-700 dark:text-saffron-400">{t("schemeBrowse")}<ArrowRightIcon size={17} /></Link>
    </article>
  );
}

export function SchemeIndex({ schemes }: { schemes: Scheme[] }) {
  const { lang, t } = useApp();
  return <div className="mx-auto max-w-6xl px-4 py-10">
    <h1 className="text-2xl font-bold sm:text-3xl">{t("latestYojana")}</h1><p className="mt-3 text-sm leading-6 text-navy-600 dark:text-navy-200">{t("schemeIndexHint")}</p>
    <div className="mt-7 grid gap-4 md:grid-cols-3">{schemes.map((scheme) => <Link key={scheme.slug} href={`/yojana/${scheme.slug}`} className="surface group flex flex-col p-5 transition hover:border-saffron-400"><GrantIcon size={25} className="text-saffron-600" /><h2 className="mt-4 text-lg font-bold">{scheme.title[lang]}</h2><p className="mt-2 flex-1 text-sm leading-6 text-navy-600 dark:text-navy-200">{scheme.summary[lang]}</p><span className="mt-5 flex items-center justify-between border-t border-navy-100 pt-4 text-sm font-semibold dark:border-navy-800">{t("schemeReadDetails")}<ArrowRightIcon size={17} className="transition group-hover:translate-x-1" /></span></Link>)}</div>
  </div>;
}
