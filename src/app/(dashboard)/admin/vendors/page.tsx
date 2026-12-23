import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireRole } from "@/lib/auth";
import { setVendorStatus } from "@/lib/actions/admin";
import { StatusPill } from "../../_components/AreaNav";
import { AdminButton } from "../_components/AdminButton";

export const metadata: Metadata = { title: "Vendors" };

export default async function AdminVendors() {
  await requireRole(["admin"], "/admin/vendors");
  const list = (await db.execute(sql`
    select v.id, v.slug, v.name, v.status, u.email,
      (select count(*)::int from products p where p.vendor_id = v.id) as products
    from vendors v join users u on u.id = v.owner_id
    order by (v.status = 'pending') desc, v.name`)).rows as { id: number; slug: string; name: string; status: string; email: string; products: number }[];
  return (
    <div className="stack">
      <h1 className="area-title">Vendors</h1>
      <div className="table-wrap"><table>
        <thead><tr><th>Shop</th><th>Owner</th><th className="r">Products</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{list.map((v) => (
          <tr key={v.id}>
            <td>{v.status === "approved" ? <Link href={`/vendors/${v.slug}`}>{v.name}</Link> : v.name}</td>
            <td>{v.email}</td><td className="r num">{v.products}</td><td><StatusPill s={v.status} /></td>
            <td className="row-actions">
              {v.status !== "approved" && <AdminButton action={setVendorStatus.bind(null, v.id, "approved")} label="Approve" />}
              {v.status !== "suspended" && <AdminButton action={setVendorStatus.bind(null, v.id, "suspended")} label="Suspend" variant="btn-ghost" />}
            </td>
          </tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}
