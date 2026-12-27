import { toPostPreview } from "@/lib/post-preview";
import { ListingPage } from "@/components/listing/ListingPage";
import { ListingSkeleton } from "@/components/shared/PageSkeletons";
import { getPublicPosts } from "@/lib/public-posts";
import { filterPosts, paginate, queryFromSearchParams, sortPosts } from "@/lib/filters";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Search" };

async function SearchResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const posts = await getPublicPosts();
  const query = queryFromSearchParams(await searchParams);
  const filtered = sortPosts(filterPosts(posts, query), query.sort);
  const paged = paginate(filtered, query.page ?? 1);
  return (
    <ListingPage
      titleKey="searchResultsFor"
      posts={paged.items.map(toPostPreview)}
      query={query}
      showCategory
      page={paged.page}
      totalPages={paged.totalPages}
      total={paged.total}
      from={paged.from}
      to={paged.to}
    />
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <Suspense key={JSON.stringify(params)} fallback={<ListingSkeleton />}>
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}
