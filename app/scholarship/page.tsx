import { categoryMetadata } from "@/lib/seo";
import { CategoryRoute, type SearchParamsPromise } from "@/components/listing/CategoryRoute";


export default function Page({ searchParams }: { searchParams: SearchParamsPromise }) {
  return <CategoryRoute category="scholarship" searchParams={searchParams} />;
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParamsPromise }) {
  return categoryMetadata("scholarship", await searchParams);
}
