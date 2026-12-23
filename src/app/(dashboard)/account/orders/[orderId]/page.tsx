import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireRole } from "@/lib/auth";
import { formatPrice } from "@/lib/money";
import { StatusPill } from "../../../_components/AreaNav";

export const metadata: Metadata = { title: "Order" };

type Props = { params: Promise<{ orderId: string }>; searchParams: Promise<{ new?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const { orderId } = await params;
  const user = await requireRole(["buyer", "vendor", "admin"], `/account/orders/${orderId}`);
  if (!/^\d{1,9}$/.test(orderId)) notFound();
  // Ownership is part of the query: someone else's order id gives a 404, the same as one that doesn't exist.
  const [order] = (await db.execute(sql`
    select id, status, total_cents as "totalCents", created_at::text as created from orders
    where id = ${Number(orderId)} and buyer_id = ${user.id}`)).rows as { id: number; status: string; totalCents: number; created: string }[];
  if (!order) notFound();
  const items = (await db.execute(sql`
    select oi.product_id as "productId", p.title, oi.quantity, oi.unit_price_cents as "unitPriceCents", v.name as vendor
    from order_items oi join products p on p.id = oi.product_id join vendors v on v.id = p.vendor_id
    where oi.order_id = ${order.id}`)).rows as { productId: number; title: string; quantity: number; unitPriceCents: number; vendor: string }[];
  const isNew = (await searchParams).new === "1";

  return (
    <div className="stack" style={{ gap: "1.5rem" }}>
      {isNew && <p className="notice" role="status">Reserved. The seller will confirm, then you pay when you collect.</p>}
      <div className="band-head" style={{ marginBottom: 0 }}><h1 className="area-title">Order #{order.id}</h1><StatusPill s={order.status} /></div>
      <p className="muted">Placed {new Date(order.created).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" })}</p>
      <div className="table-wrap"><table>
        <thead><tr><th>Item</th><th>Shop</th><th className="r">Qty</th><th className="r">Price</th></tr></thead>
        <tbody>{items.map((i) => (
          <tr key={i.productId}><td><Link href={`/products/${i.productId}`}>{i.title}</Link></td><td>{i.vendor}</td><td className="r num">{i.quantity}</td><td className="r num">{formatPrice(i.unitPriceCents * i.quantity)}</td></tr>
        ))}</tbody>
        <tfoot><tr><th colSpan={3}>Total, paid at collection</th><th className="r num">{formatPrice(order.totalCents)}</th></tr></tfoot>
      </table></div>
      <p><Link href="/account/orders">All orders</Link></p>
    </div>
  );
}
