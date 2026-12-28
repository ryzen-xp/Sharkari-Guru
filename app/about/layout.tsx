import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("About Sharkari Guru", "Learn about Sharkari Guru, an independent portal for government recruitment, exam notices and scheme guides.", "/about");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
