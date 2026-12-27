"use client";

import { useLinkStatus } from "next/link";
import { ArrowRightIcon } from "@/components/shared/Icons";
import { Spinner } from "./Spinner";

export function LinkFeedback() {
  const { pending } = useLinkStatus();
  return <span className="inline-flex size-5 shrink-0 items-center justify-center text-navy-400">{pending ? <><Spinner /><span className="sr-only">Opening page…</span></> : <ArrowRightIcon size={16} />}</span>;
}
