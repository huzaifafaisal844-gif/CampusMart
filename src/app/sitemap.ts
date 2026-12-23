import type { MetadataRoute } from "next";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getCategories, getVendors } from "@/lib/queries";
import { ARTICLES } from "./(marketing)/help/_content/articles";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const [cats, vendors, products] = await Promise.all([
    getCategories(), getVendors(),
    db.execute(sql`select p.id, p.updated_at as "updatedAt" from products p join vendors v on v.id = p.vendor_id
                   where p.status = 'published' and v.status = 'approved' order by p.id`),
  ]);
  return [
    { url: site, changeFrequency: "hourly", priority: 1 },
    { url: `${site}/products`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${site}/vendors`, changeFrequency: "daily" },
    { url: `${site}/help` },
    ...ARTICLES.map((a) => ({ url: `${site}/help/${a.topic}/${a.slug}` })),
    ...cats.map((c) => ({ url: `${site}/categories/${c.path}`, changeFrequency: "daily" as const })),
    ...vendors.map((v) => ({ url: `${site}/vendors/${v.slug}`, changeFrequency: "daily" as const })),
    ...(products.rows as { id: number; updatedAt: Date }[]).map((p) => ({ url: `${site}/products/${p.id}`, lastModified: p.updatedAt })),
  ];
}
