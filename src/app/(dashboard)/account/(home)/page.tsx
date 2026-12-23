import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireRole } from "@/lib/auth";
import { formatPrice } from "@/lib/money";
import { StatusPill } from "../../_components/AreaNav";

export const metadata: Metadata = { title: "Your account" };

export default async function Account() {
  const user = await requireRole(["buyer", "vendor", "admin"], "/account");
  const [counts] = (await db.execute(sql`select
      (select count(*)::int from orders where buyer_id = ${user.id}) as orders,
      (select count(*)::int from orders where buyer_id = ${user.id} and status in ('reserved','confirmed')) as open,
      (select count(*)::int from wishlist_items where user_id = ${user.id}) as saved`)).rows as { orders: number; open: number; saved: number }[];
  const recent = (await db.execute(sql`select id, status, total_cents as "totalCents", created_at::date::text as date
      from orders where buyer_id = ${user.id} order by created_at desc, id desc limit 3`)).rows as { id: number; status: string; totalCents: number; date: string }[];
  return (
    <div className="stack" style={{ gap: "2rem" }}>
      <h1 className="area-title">Your account</h1>
      <p className="muted">Signed in as {user.name}</p>
      {user.role !== "buyer" && <p className="muted">You&apos;re signed in as a {user.role}. Your main tools are in the <Link href={user.role === "admin" ? "/admin" : "/vendor/dashboard"}>{user.role} area</Link>.</p>}
      <div className="stat-row">
        <div className="stat"><b>{counts.open}</b>open reservations</div>
        <div className="stat"><b>{counts.orders}</b>orders in total</div>
        <div className="stat"><b>{counts.saved}</b>saved items</div>
      </div>
      <section className="stack">
        <h2 className="h-small">Recent orders</h2>
        {recent.length ? (
          <ul className="plain-list">{recent.map((o) => (
            <li key={o.id}><Link href={`/account/orders/${o.id}`}>Order #{o.id}</Link> <span className="muted">· {o.date} ·</span> <span className="num">{formatPrice(o.totalCents)}</span> <StatusPill s={o.status} /></li>
          ))}</ul>
        ) : <p className="muted">No orders yet. <Link href="/products">Browse the catalogue</Link>.</p>}
      </section>
    </div>
  );
}
