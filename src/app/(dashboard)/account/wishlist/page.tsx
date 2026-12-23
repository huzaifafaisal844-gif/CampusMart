import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireRole } from "@/lib/auth";
import { ProductGrid } from "@/components/ProductCard";
import type { ProductCard } from "@/lib/queries";

export const metadata: Metadata = { title: "Wishlist" };

export default async function Wishlist() {
  const user = await requireRole(["buyer", "vendor", "admin"], "/account/wishlist");
  const items = (await db.execute(sql`
    select p.id, p.title, p.price_cents as "priceCents", p.stock, v.name as "vendorName", v.slug as "vendorSlug", c.path as "categoryPath",
           null::float as rating, 0 as "reviewCount",
           (select url from product_images i where i.product_id = p.id order by position limit 1) as image
    from wishlist_items w join products p on p.id = w.product_id join vendors v on v.id = p.vendor_id join categories c on c.id = p.category_id
    where w.user_id = ${user.id} and p.status = 'published' and v.status = 'approved' order by p.title`)).rows as ProductCard[];
  return (
    <div className="stack">
      <h1 className="area-title">Wishlist</h1>
      {items.length ? <ProductGrid items={items} /> : <p className="muted">Nothing saved yet. Press Save on any product. <Link href="/products">Browse</Link></p>}
    </div>
  );
}
