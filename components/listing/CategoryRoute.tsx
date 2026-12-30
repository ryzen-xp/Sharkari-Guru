import { toPostPreview } from "@/lib/post-preview";
import { ListingPage } from "@/components/listing/ListingPage";
import { getPublicPosts } from "@/lib/public-posts";
import { CATEGORY_META } from "@/lib/constants";
import { filterPosts, paginate, queryFromSearchParams, sortPosts } from "@/lib/filters";
import type { Category } from "@/lib/types";
import { Suspense } from "react";
import { ListingSkeleton } from "@/components/shared/PageSkeletons";

export type SearchParamsPromise = Promise<
  Record<string, string | string[] | undefined>
>;

async function CategoryListing({
  category,
  searchParams,
}: {
  category: Category;
  searchParams: SearchParamsPromise;
}) {
  const query = queryFromSearchParams(await searchParams);
  const posts = await getPublicPosts(category, undefined, undefined, query.q);
  const matches = filterPosts(posts, { ...query, category, q: undefined });
  const filtered = query.sort || !query.q ? sortPosts(matches, query.sort) : matches;
  const paged = paginate(filtered, query.page ?? 1);
  return (
    <ListingPage
      titleKey={CATEGORY_META[category].listingKey}
      posts={paged.items.map(toPostPreview)}
      query={{ ...query, category }}
      lockedCategory={category}
      page={paged.page}
      totalPages={paged.totalPages}
      total={paged.total}
      from={paged.from}
      to={paged.to}
    />
  );
}

export async function CategoryRoute({
  category,
  searchParams,
}: {
  category: Category;
  searchParams: SearchParamsPromise;
}) {
  const params = await searchParams;
  return (
    <Suspense key={JSON.stringify([category, params])} fallback={<ListingSkeleton />}>
      <CategoryListing category={category} searchParams={searchParams} />
    </Suspense>
  );
}
