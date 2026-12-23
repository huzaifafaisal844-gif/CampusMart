import { requireRole, getOwnVendor } from "@/lib/auth";
import { AreaNav } from "../_components/AreaNav";

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["vendor"], "/vendor/dashboard");
  const vendor = await getOwnVendor(user.id);
  return (
    <div className="area">
      <AreaNav title={vendor?.name ?? "Your shop"} who={user.email}
        links={[["/vendor/dashboard", "Dashboard"], ["/vendor/products", "Products", true], ["/vendor/products/new", "New product"], ["/vendor/orders", "Orders"]]} />
      <div>{children}</div>
    </div>
  );
}
