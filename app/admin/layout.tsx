import { WorkspaceGuard } from "@/components/staff/WorkspaceAccess";
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <WorkspaceGuard ownerOnly>{children}</WorkspaceGuard>;
}
