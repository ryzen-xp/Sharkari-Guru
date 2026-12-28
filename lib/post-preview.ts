import type { Post } from "@/lib/types";

/** Listing cards do not need article bodies, application steps, or document links. */
export function toPostPreview(post: Post): Post {
  return {
    ...post,
    jobContent: undefined,
    bodyMarkdown: "",
    summaryEn: "",
    summaryHi: "",
    eligibilityEn: "",
    eligibilityHi: "",
    howToEn: "",
    howToHi: "",
    fee: "",
    ageLimit: "",
    officialUrl: "",
    sourceUrl: "",
    links: [],
  };
}
