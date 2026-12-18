import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SchemeDetail } from "@/components/yojana/SchemeDetail";
import { getScheme, schemes } from "@/data/yojana";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return schemes.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const scheme = getScheme((await params).slug);
  if (!scheme) return { title: "Not found" };
  return { title: `${scheme.title.en} — Eligibility, Documents & Fees`, description: scheme.summary.en };
}

export default async function SchemePage({ params }: Props) {
  const scheme = getScheme((await params).slug);
  if (!scheme) notFound();
  return <SchemeDetail scheme={scheme} />;
}
