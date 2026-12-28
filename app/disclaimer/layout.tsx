import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("Disclaimer & Official Sources", "Read the Sharkari Guru disclaimer, independent-site status and guidance on verifying notices with official authorities.", "/disclaimer");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
