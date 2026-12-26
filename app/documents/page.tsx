import { CategoryRoute, type SearchParamsPromise } from "@/components/listing/CategoryRoute";
export default function Page({ searchParams }: { searchParams: SearchParamsPromise }) {
  return <CategoryRoute category="documents" searchParams={searchParams} />;
}
