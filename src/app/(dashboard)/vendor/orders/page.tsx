import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { formatPrice } from "@/lib/money";
import { vendorContext } from "../_components/guard";
import { NotApproved } from "../_components/NotApproved";
import { OrderStatusForm } from "../_components/OrderStatusForm";
import { StatusPill } from "../../_components/AreaNav";

export const metadata: Metadata = { title: "Incoming orders" };

export default async function VendorOrders() {
  const { vendor, approved } = await vendorContext("/vendor/orders");
  if (!vendor || !approved) return <div className="stack"><h1 className="area-title">Orders</h1><NotApproved status={vendor?.status} /></div>;
  // Only this vendor's lines of each order, open ones first.
  const orders = (await db.execute(sql`
    select o.id, o.status, o.created_at::date::text as date, u.name as buyer,
           string_agg(p.title || ' × ' || oi.quantity, ', ') as items, sum(oi.quantity * oi.unit_price_cents)::int as "totalCents"
    from orders o join order_items oi on oi.order_id = o.id join products p on p.id = oi.product_id join users u on u.id = o.buyer_id
    where p.vendor_id = ${vendor.id}
    group by o.id, u.name
    order by (o.status in ('reserved','confirmed')) desc, o.created_at desc limit 100`)).rows as { id: number; status: string; date: string; buyer: string; items: string; totalCents: number }[];
  return (
    <div className="stack">
      <h1 className="area-title">Orders</h1>
      <div className="table-wrap"><table>
        <thead><tr><th>Order</th><th>Buyer</th><th>Items</th><th className="r">Your share</th><th>Status</th><th>Change</th></tr></thead>
        <tbody>{orders.map((o) => (
          <tr key={o.id}><td className="num">#{o.id}<br /><span className="muted small">{o.date}</span></td><td>{o.buyer}</td><td>{o.items}</td><td className="r num">{formatPrice(o.totalCents)}</td><td><StatusPill s={o.status} /></td><td><OrderStatusForm orderId={o.id} status={o.status} /></td></tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}
