import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireRole } from "@/lib/auth";
import { formatPrice } from "@/lib/money";
import { StatusPill } from "../../../_components/AreaNav";

export const metadata: Metadata = { title: "Your orders" };

export default async function Orders() {
  const user = await requireRole(["buyer", "vendor", "admin"], "/account/orders");
  const orders = (await db.execute(sql`
    select o.id, o.status, o.total_cents as "totalCents", o.created_at::date::text as date,
           (select count(*)::int from order_items where order_id = o.id) as items
    from orders o where o.buyer_id = ${user.id} order by o.created_at desc, o.id desc limit 100`)).rows as { id: number; status: string; totalCents: number; date: string; items: number }[];
  return (
    <div className="stack">
      <h1 className="area-title">Orders</h1>
      {orders.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Order</th><th>Date</th><th className="r">Items</th><th className="r">Total</th><th>Status</th></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}><td><Link href={`/account/orders/${o.id}`}>#{o.id}</Link></td><td>{o.date}</td><td className="r num">{o.items}</td><td className="r num">{formatPrice(o.totalCents)}</td><td><StatusPill s={o.status} /></td></tr>
          ))}</tbody>
        </table></div>
      ) : <p className="muted">No orders yet.</p>}
    </div>
  );
}
