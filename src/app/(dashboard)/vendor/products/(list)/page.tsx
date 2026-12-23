import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { formatPrice } from "@/lib/money";
import { vendorContext } from "../../_components/guard";
import { NotApproved } from "../../_components/NotApproved";
import { RowActions } from "../../_components/RowActions";
import { StatusPill } from "../../../_components/AreaNav";

export const metadata: Metadata = { title: "Your products" };

export default async function VendorProducts({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { vendor, approved } = await vendorContext("/vendor/products");
  if (!vendor || !approved) return <div className="stack"><h1 className="area-title">Products</h1><NotApproved status={vendor?.status} /></div>;
  const list = (await db.execute(sql`
    select id, title, price_cents as "priceCents", stock, status, updated_at::date::text as updated
    from products where vendor_id = ${vendor.id} order by updated_at desc, id desc limit 200`)).rows as { id: number; title: string; priceCents: number; stock: number; status: string; updated: string }[];
  const saved = (await searchParams).saved;
  return (
    <div className="stack">
      <div className="band-head" style={{ marginBottom: 0 }}><h1 className="area-title">Products</h1><Link className="btn btn-red" href="/vendor/products/new">New product</Link></div>
      {saved && <p className="notice" role="status">Saved. The public pages update within a minute, or press Publish now.</p>}
      <div className="table-wrap"><table>
        <thead><tr><th>Title</th><th className="r">Price</th><th className="r">Stock</th><th>Status</th><th>Updated</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{list.map((p) => (
          <tr key={p.id}>
            <td><Link href={`/vendor/products/${p.id}/edit`}>{p.title}</Link></td>
            <td className="r num">{formatPrice(p.priceCents)}</td><td className="r num">{p.stock}</td>
            <td><StatusPill s={p.status} /></td><td className="num">{p.updated}</td>
            <td><RowActions id={p.id} title={p.title} /></td>
          </tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}
