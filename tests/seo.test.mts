import assert from "node:assert/strict";
import test from "node:test";
import { categoryMetadata, jobPostingSchema, postMetadata, postStructuredData, serializeJsonLd } from "../lib/seo.ts";
import { siteUrl } from "../lib/site.ts";
import type { Post } from "../lib/types.ts";

const post: Post = {
  id: "test", slug: "example-clerk", category: "jobs", titleEn: "Example clerk recruitment", titleHi: "Example clerk recruitment",
  examBody: "Other", state: "Delhi", qualification: "12th", vacancies: 1,
  dates: { last: "2026-12-31" }, fee: "", ageLimit: "", eligibilityEn: "12th pass", eligibilityHi: "",
  howToEn: "Apply on the official portal", howToHi: "", officialUrl: "https://example.org/apply",
  publishedAt: "2026-12-20T10:00:00Z", status: "open", summaryEn: "A source-backed clerk vacancy.",
  bodyMarkdown: "## Duties\nMaintain records.\n## Eligibility\n12th pass.\n## Apply\nUse the official portal.",
  jobPosting: { title: "Clerk", organization: "Example employer", city: "New Delhi", region: "Delhi", country: "IN", datePosted: "2026-12-20" },
};
const now = new Date("2026-12-28T12:00:00Z");

test("job markup requires a verified opening and excludes non-job categories", () => {
  assert.equal(jobPostingSchema(post, now)?.["@type"], "JobPosting");
  assert.equal(jobPostingSchema({ ...post, jobPosting: undefined }, now), null);
  for (const category of ["results", "admit-card", "yojana", "admission"] as const) {
    assert.equal(jobPostingSchema({ ...post, category }, now), null);
  }
  assert.equal(jobPostingSchema({ ...post, status: "closed" }, now), null);
  assert.equal(jobPostingSchema({ ...post, bodyMarkdown: "" }, now), null);
  assert.equal(jobPostingSchema({ ...post, jobPosting: { ...post.jobPosting!, city: "" } }, now), null);
  assert.equal(jobPostingSchema({ ...post, jobPosting: { ...post.jobPosting!, datePosted: "2027-01-01" } }, now), null);
});

test("expired and invalid deadlines remove markup, respecting the IST deadline", () => {
  assert.ok(jobPostingSchema(post, new Date("2026-12-31T18:29:58Z")));
  assert.equal(jobPostingSchema(post, new Date("2026-12-31T18:30:00Z")), null);
  for (const last of [undefined, "2026-02-30", "2026-12-27", "invalid"]) {
    assert.equal(jobPostingSchema({ ...post, dates: { last } }, now), null);
  }
  assert.equal(postStructuredData(post, new Date("2027-01-01"))[1]["@type"], "Article");
});

test("JSON-LD cannot terminate its script element", () => {
  const title = '</script><script>alert("test")</script>';
  const output = serializeJsonLd({ title });
  assert.equal(output.includes("<"), false);
  assert.deepEqual(JSON.parse(output), { title });
  const schema = jobPostingSchema({ ...post, bodyMarkdown: '<img src=x onerror="bad">' }, now);
  assert.ok(schema?.description.includes("&lt;img"));
});

test("notice canonical URLs and social descriptions describe the current page", () => {
  const metadata = postMetadata(post);
  assert.equal(metadata.alternates?.canonical, siteUrl("/jobs/example-clerk"));
  assert.equal(metadata.description, post.summaryEn);
  assert.equal(metadata.openGraph?.title, post.titleEn);
});

test("paginated categories have distinct canonicals and filters are noindex", () => {
  assert.equal(categoryMetadata("jobs", { page: "2" }).alternates?.canonical, siteUrl("/jobs?page=2"));
  assert.equal(categoryMetadata("jobs", { page: "bad" }).alternates?.canonical, siteUrl("/jobs"));
  assert.deepEqual(categoryMetadata("jobs", { state: "Delhi" }).robots, { index: false, follow: true });
  assert.equal(categoryMetadata("jobs").robots, undefined);
});
