import { requireRole } from "@/lib/auth";
import { AreaNav } from "../_components/AreaNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["admin"], "/admin");
  return (
    <div className="area">
      <AreaNav title="Admin" who={user.email} links={[["/admin", "Overview", true], ["/admin/vendors", "Vendors"], ["/admin/reports", "Reports"]]} />
      <div>{children}</div>
    </div>
  );
}
