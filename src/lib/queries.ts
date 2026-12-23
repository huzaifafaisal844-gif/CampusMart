import "server-only";
import { unstable_cache } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { encodeCursor, decodeCursor } from "./cursor";
import type { z } from "zod";
import type { catalogueSchema } from "./validation";

/* Public, cacheable reads. Tags: "products", "product:<id>", "vendor:<slug>", "categories", "reviews:<id>".
   Only published products from approved vendors are ever visible here. */

export type ProductCard = {
  id: number; title: string; priceCents: number; stock: number;
  vendorName: string; vendorSlug: string; categoryPath: string;
  rating: number | null; reviewCount: number; image: string | null;
};

const rows = async <T,>(q: ReturnType<typeof sql>) => (await db.execute(q)).rows as T[];
const VISIBLE = sql`p.status = 'published' and v.status = 'approved'`;

// One query for the card list: vendor name, rating and first image come from joins and a
// pre-aggregated review subquery, not one query per card (the N+1 fix, see docs/performance.md).
const CARD_SELECT = sql`
  select p.id, p.title, p.price_cents as "priceCents", p.stock, p.created_at as "createdAt",
         v.name as "vendorName", v.slug as "vendorSlug", c.path as "categoryPath",
         r.avg as rating, coalesce(r.n, 0)::int as "reviewCount",
         (select url from product_images i where i.product_id = p.id order by position limit 1) as image
  from products p
  join vendors v on v.id = p.vendor_id
  join categories c on c.id = p.category_id
  left join lateral (select round(avg(rating)::numeric, 1)::float as avg, count(*) as n
                     from reviews where product_id = p.id) r on true`;

export const getFeatured = unstable_cache(
  async () => rows<ProductCard>(sql`${CARD_SELECT} where ${VISIBLE} and p.stock > 0 order by p.created_at desc, p.id desc limit 8`),
  ["featured"], { tags: ["products"], revalidate: 60 },
);

export type Category = { id: number; parentId: number | null; slug: string; name: string; path: string; productCount: number };
export const getCategories = unstable_cache(
  async () => rows<Category>(sql`
    select c.id, c.parent_id as "parentId", c.slug, c.name, c.path,
      (select count(*)::int from products p join vendors v on v.id = p.vendor_id join categories c2 on c2.id = p.category_id
       where ${VISIBLE} and (c2.path = c.path or c2.path like c.path || '/%')) as "productCount"
    from categories c order by c.path`),
  ["categories"], { tags: ["categories", "products"], revalidate: 3600 },
);

export type Catalogue = z.infer<typeof catalogueSchema>;
export const PAGE_SIZE = 24;

/** Keyset pagination: "where (sort_key, id) < (cursor)" instead of OFFSET, so page 80 costs the same as page 1. */
export async function searchProductsRaw(p: Catalogue) {
  const cur = decodeCursor(p.cursor);
  const where = [VISIBLE];
  if (p.q) where.push(sql`p.title ilike ${"%" + p.q.replace(/[%_\\]/g, "\\$&") + "%"}`);
  if (p.category) where.push(sql`(c.path = ${p.category} or c.path like ${p.category + "/%"})`);
  if (p.min !== undefined) where.push(sql`p.price_cents >= ${p.min * 100}`);
  if (p.max !== undefined) where.push(sql`p.price_cents <= ${p.max * 100}`);
  const [col, dir] = p.sort === "price-asc" ? [sql`p.price_cents`, "asc"] : p.sort === "price-desc" ? [sql`p.price_cents`, "desc"] : [sql`p.created_at`, "desc"];
  if (cur) {
    const v = p.sort === "new" ? sql`${String(cur.v)}::timestamptz` : sql`${Number(cur.v)}`;
    where.push(dir === "asc" ? sql`(${col}, p.id) > (${v}, ${cur.id})` : sql`(${col}, p.id) < (${v}, ${cur.id})`);
  }
  const order = dir === "asc" ? sql`${col} asc, p.id asc` : sql`${col} desc, p.id desc`;
  const list = await rows<ProductCard & { createdAt: string | Date }>(
    sql`${CARD_SELECT} where ${sql.join(where, sql` and `)} order by ${order} limit ${PAGE_SIZE + 1}`,
  );
  const more = list.length > PAGE_SIZE;
  const items = list.slice(0, PAGE_SIZE);
  const last = items.at(-1);
  const nextCursor = more && last
    ? encodeCursor({ id: last.id, v: p.sort === "new" ? new Date(last.createdAt).toISOString() : last.priceCents })
    : null;
  return { items, nextCursor };
}

// Catalogue search results, cached per distinct query for 5 minutes and dropped when the "products" tag is revalidated.
// Used by the ISR page /catalogue/[key] (what /products?... is rewritten to) and by GET /api/products.
export const searchProducts = unstable_cache(searchProductsRaw, ["search"], { tags: ["products"], revalidate: 300 });

export type ProductDetail = ProductCard & {
  description: string; vendorId: number; categoryName: string; images: string[]; updatedAt: string;
};
export const getProduct = (id: number) => unstable_cache(async () => {
  const [p] = await rows<ProductDetail>(sql`
    select p.id, p.title, p.description, p.price_cents as "priceCents", p.stock, p.updated_at::text as "updatedAt",
           v.id as "vendorId", v.name as "vendorName", v.slug as "vendorSlug", c.path as "categoryPath", c.name as "categoryName",
           r.avg as rating, coalesce(r.n, 0)::int as "reviewCount",
           coalesce((select array_agg(url order by position) from product_images where product_id = p.id), '{}') as images
    from products p join vendors v on v.id = p.vendor_id join categories c on c.id = p.category_id
    left join lateral (select round(avg(rating)::numeric, 1)::float as avg, count(*) as n from reviews where product_id = p.id) r on true
    where p.id = ${id} and ${VISIBLE}`);
  return p ?? null;
}, ["product", String(id)], { tags: ["products", `product:${id}`], revalidate: 3600 })();

export type Review = { id: number; rating: number; body: string; author: string; createdAt: string };
export const getReviews = (productId: number) => unstable_cache(
  async () => rows<Review>(sql`
    select r.id, r.rating, r.body, split_part(u.name, ' ', 1) as author, r.created_at::date::text as "createdAt"
    from reviews r join users u on u.id = r.user_id where r.product_id = ${productId}
    order by r.created_at desc limit 20`),
  ["reviews", String(productId)], { tags: [`reviews:${productId}`, `product:${productId}`], revalidate: 3600 },
)();

export const getPopularProductIds = async (n: number) =>
  (await rows<{ id: number }>(sql`
    select p.id from products p join vendors v on v.id = p.vendor_id
    join order_items oi on oi.product_id = p.id
    where ${VISIBLE} group by p.id order by count(*) desc limit ${n}`)).map((r) => r.id);

export type VendorSummary = { id: number; slug: string; name: string; description: string; productCount: number; rating: number | null; images: (string | null)[] };
export const getVendors = unstable_cache(
  async () => rows<VendorSummary>(sql`
    select v.id, v.slug, v.name, v.description,
      (select count(*)::int from products p where p.vendor_id = v.id and p.status = 'published') as "productCount",
      (select round(avg(r.rating)::numeric, 1)::float from reviews r join products p on p.id = r.product_id where p.vendor_id = v.id) as rating,
      -- first picture of the three newest listings, for the stall cover
      array(select (select url from product_images i where i.product_id = p.id order by position limit 1)
            from products p where p.vendor_id = v.id and p.status = 'published' order by p.created_at desc limit 3) as images
    from vendors v where v.status = 'approved' order by v.name`),
  ["vendors"], { tags: ["vendors", "products"], revalidate: 60 },
);

export const getVendor = (slug: string) => unstable_cache(async () => {
  const [v] = await rows<VendorSummary>(sql`
    select v.id, v.slug, v.name, v.description, 0 as "productCount",
      (select round(avg(r.rating)::numeric, 1)::float from reviews r join products p on p.id = r.product_id where p.vendor_id = v.id) as rating
    from vendors v where v.slug = ${slug} and v.status = 'approved'`);
  if (!v) return null;
  const products = await rows<ProductCard>(sql`${CARD_SELECT} where ${VISIBLE} and v.id = ${v.id} order by p.created_at desc, p.id desc limit 48`);
  return { ...v, productCount: products.length, products, images: products.slice(0, 5).map((p) => p.image) };
}, ["vendor", slug], { tags: [`vendor:${slug}`, "products"], revalidate: 60 })();

export const getCategoryPage = (path: string) => unstable_cache(async () => {
  const [cat] = await rows<Category>(sql`select id, parent_id as "parentId", slug, name, path, 0 as "productCount" from categories where path = ${path}`);
  if (!cat) return null;
  const products = await rows<ProductCard>(sql`${CARD_SELECT} where ${VISIBLE} and (c.path = ${path} or c.path like ${path + "/%"})
    order by p.created_at desc, p.id desc limit 24`);
  return { category: cat, products };
}, ["category", path], { tags: ["categories", "products"], revalidate: 60 })();

/** Never cached: the live stock badge reads this. */
export async function getStock(id: number) {
  const [r] = await rows<{ stock: number }>(sql`
    select p.stock from products p join vendors v on v.id = p.vendor_id where p.id = ${id} and ${VISIBLE}`);
  return r ? r.stock : null;
}
