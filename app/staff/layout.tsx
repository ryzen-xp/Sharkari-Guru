export const metadata = { robots: { index: false, follow: false } };
import { WorkspaceGuard } from "@/components/staff/WorkspaceAccess";
export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <WorkspaceGuard>{children}</WorkspaceGuard>;
}
