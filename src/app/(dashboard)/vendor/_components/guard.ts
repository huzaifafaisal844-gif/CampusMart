import "server-only";
import { requireRole, getOwnVendor } from "@/lib/auth";

/** Every vendor page calls this: role check, then the shop this user owns. */
export async function vendorContext(next: string) {
  const user = await requireRole(["vendor"], next);
  const vendor = await getOwnVendor(user.id);
  return { user, vendor, approved: vendor?.status === "approved" };
}
