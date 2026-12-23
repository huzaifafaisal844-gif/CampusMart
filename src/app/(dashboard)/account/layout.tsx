import { requireRole } from "@/lib/auth";
import { AreaNav } from "../_components/AreaNav";

// The sidebar lives in the layout, so it persists (no re-render) while moving between account pages.
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["buyer", "vendor", "admin"], "/account");
  return (
    <div className="area">
      <AreaNav title="Your account" who={user.email} links={[["/account", "Overview", true], ["/account/orders", "Orders"], ["/account/wishlist", "Wishlist"]]} />
      <div>{children}</div>
    </div>
  );
}
