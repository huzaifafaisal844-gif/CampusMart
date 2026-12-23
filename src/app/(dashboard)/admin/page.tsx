import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireRole } from "@/lib/auth";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminHome() {
  await requireRole(["admin"], "/admin");
  const [s] = (await db.execute(sql`select
    (select count(*)::int from users) as users,
    (select count(*)::int from vendors where status = 'approved') as approved,
    (select count(*)::int from vendors where status = 'pending') as pending,
    (select count(*)::int from products where status = 'published') as live,
    (select count(*)::int from orders) as orders,
    (select coalesce(sum(total_cents), 0)::bigint::text from orders where status = 'completed') as gmv`)).rows as Record<string, number | string>[];
  const months = (await db.execute(sql`
    select to_char(date_trunc('month', created_at), 'Mon YYYY') as month, count(*)::int as orders, sum(total_cents)::bigint::text as total
    from orders where created_at > now() - interval '6 months' group by date_trunc('month', created_at) order by date_trunc('month', created_at) desc`)).rows as { month: string; orders: number; total: string }[];
  return (
    <div className="stack" style={{ gap: "2rem" }}>
      <h1 className="area-title">Platform overview</h1>
      <div className="stat-row">
        <div className="stat"><b>{s.users}</b>users</div>
        <div className="stat"><b>{s.approved}</b>approved shops</div>
        <div className="stat"><b>{s.pending}</b>shops awaiting approval</div>
        <div className="stat"><b>{s.live}</b>live listings</div>
        <div className="stat"><b>{s.orders}</b>orders</div>
        <div className="stat"><b>{formatPrice(Number(s.gmv))}</b>completed sales</div>
      </div>
      <section className="stack">
        <h2 className="h-small">Last six months</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Month</th><th className="r">Orders</th><th className="r">Value</th></tr></thead>
          <tbody>{months.map((m) => <tr key={m.month}><td>{m.month}</td><td className="r num">{m.orders}</td><td className="r num">{formatPrice(Number(m.total))}</td></tr>)}</tbody>
        </table></div>
      </section>
    </div>
  );
}
