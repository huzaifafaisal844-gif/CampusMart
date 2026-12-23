import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireRole } from "@/lib/auth";
import { removeReview, unlistProduct } from "@/lib/actions/admin";
import { formatPrice } from "@/lib/money";
import { AdminButton } from "../_components/AdminButton";

export const metadata: Metadata = { title: "Reports" };

export default async function Reports() {
  await requireRole(["admin"], "/admin/reports");
  const lowRated = (await db.execute(sql`
    select r.id, r.rating, r.body, p.id as "productId", p.title, u.email
    from reviews r join products p on p.id = r.product_id join users u on u.id = r.user_id
    where r.rating <= 2 order by r.created_at desc limit 15`)).rows as { id: number; rating: number; body: string; productId: number; title: string; email: string }[];
  const byCategory = (await db.execute(sql`
    select split_part(c.path, '/', 1) as top, count(distinct o.id)::int as orders, sum(oi.quantity * oi.unit_price_cents)::bigint::text as value
    from order_items oi join orders o on o.id = oi.order_id join products p on p.id = oi.product_id join categories c on c.id = p.category_id
    where o.status = 'completed' group by 1 order by sum(oi.quantity * oi.unit_price_cents) desc`)).rows as { top: string; orders: number; value: string }[];
  return (
    <div className="stack" style={{ gap: "2rem" }}>
      <h1 className="area-title">Reports</h1>
      <section className="stack">
        <h2 className="h-small">Completed sales by shelf</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Shelf</th><th className="r">Orders</th><th className="r">Value</th></tr></thead>
          <tbody>{byCategory.map((c) => <tr key={c.top}><td style={{ textTransform: "capitalize" }}>{c.top}</td><td className="r num">{c.orders}</td><td className="r num">{formatPrice(Number(c.value))}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section className="stack">
        <h2 className="h-small">Low ratings to check</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Product</th><th>Review</th><th>By</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{lowRated.map((r) => (
            <tr key={r.id}>
              <td><Link href={`/products/${r.productId}`}>{r.title}</Link></td>
              <td>{"★".repeat(r.rating)} {r.body}</td><td className="small">{r.email}</td>
              <td className="row-actions">
                <AdminButton action={removeReview.bind(null, r.id)} label="Remove review" variant="btn-ghost" />
                <AdminButton action={unlistProduct.bind(null, r.productId)} label="Unlist product" variant="btn-ghost" />
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
    </div>
  );
}
