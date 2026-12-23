import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { formatPrice } from "@/lib/money";
import { vendorContext } from "../_components/guard";
import { NotApproved } from "../_components/NotApproved";

export const metadata: Metadata = { title: "Vendor dashboard" };

export default async function VendorDashboard() {
  const { vendor, approved } = await vendorContext("/vendor/dashboard");
  if (!vendor || !approved) return <div className="stack"><h1 className="area-title">Dashboard</h1><NotApproved status={vendor?.status} /></div>;

  const [s] = (await db.execute(sql`
    select coalesce(sum(oi.quantity * oi.unit_price_cents) filter (where o.status = 'completed'), 0)::int as revenue,
           count(distinct o.id) filter (where o.status in ('reserved','confirmed'))::int as open,
           coalesce(sum(oi.quantity) filter (where o.status = 'completed'), 0)::int as units,
           (select count(*)::int from products where vendor_id = ${vendor.id} and status = 'published') as live
    from order_items oi join orders o on o.id = oi.order_id join products p on p.id = oi.product_id
    where p.vendor_id = ${vendor.id}`)).rows as { revenue: number; open: number; units: number; live: number }[];
  const top = (await db.execute(sql`
    select p.id, p.title, sum(oi.quantity)::int as units, sum(oi.quantity * oi.unit_price_cents)::int as revenue
    from order_items oi join orders o on o.id = oi.order_id join products p on p.id = oi.product_id
    where p.vendor_id = ${vendor.id} and o.status = 'completed'
    group by p.id order by revenue desc limit 5`)).rows as { id: number; title: string; units: number; revenue: number }[];

  return (
    <div className="stack" style={{ gap: "2rem" }}>
      <div className="band-head" style={{ marginBottom: 0 }}>
        <h1 className="area-title">Dashboard</h1>
        <Link className="btn btn-red" href="/vendor/products/new">New product</Link>
      </div>
      <div className="stat-row">
        <div className="stat"><b>{formatPrice(s.revenue)}</b>collected from completed orders</div>
        <div className="stat"><b>{s.open}</b><Link href="/vendor/orders">orders to hand over</Link></div>
        <div className="stat"><b>{s.units}</b>units sold</div>
        <div className="stat"><b>{s.live}</b>products live</div>
      </div>
      <section className="stack">
        <h2 className="h-small">Best sellers</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Product</th><th className="r">Units</th><th className="r">Revenue</th></tr></thead>
          <tbody>{top.map((t) => <tr key={t.id}><td><Link href={`/vendor/products/${t.id}/edit`}>{t.title}</Link></td><td className="r num">{t.units}</td><td className="r num">{formatPrice(t.revenue)}</td></tr>)}</tbody>
        </table></div>
      </section>
      <p className="muted">Your public page: <Link href={`/s/${vendor.slug}`}>/s/{vendor.slug}</Link></p>
    </div>
  );
}
