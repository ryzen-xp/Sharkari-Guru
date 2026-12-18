import type { Metadata } from "next";
import { SchemeIndex } from "@/components/yojana/SchemeDetail";
import { schemes } from "@/data/yojana";

export const metadata: Metadata = { title: "Yojana — Eligibility, Documents & Fees", description: "Understand government schemes, benefits, eligibility, required documents and costs before visiting the official portal." };

export default function YojanaPage() {
  return <SchemeIndex schemes={schemes} />;
}
