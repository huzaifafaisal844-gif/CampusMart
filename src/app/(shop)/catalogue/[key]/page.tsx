import type { Metadata } from "next";
import Link from "next/link";
import { paramsFromKey } from "@/lib/catalogue-key";
import { getCategories, searchProducts } from "@/lib/queries";
import { ProductGrid } from "@/components/ProductCard";
import { FilterDrawer } from "./_components/FilterDrawer";

// Public URL is /products?q=&category=&min=&max=&sort=&cursor=. proxy.ts rewrites it here with the query
// folded into [key], so every distinct search is an ISR page: the unfiltered view is built at deploy time,
// the rest on first request, all refreshed every 60 s or at once when revalidateTag("products") runs.
export const revalidate = 60;
export const generateStaticParams = () => [{ key: "all" }];

export const metadata: Metadata = { title: "Catalogue", description: "Search every listing from student shops and societies.", alternates: { canonical: "/products" } };

export default async function Catalogue({ params: route }: { params: Promise<{ key: string }> }) {
  const params = paramsFromKey((await route).key);
  const [{ items, nextCursor }, categories] = await Promise.all([searchProducts(params), getCategories()]);
  const qs = (extra: Record<string, string | undefined>) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: params.q, category: params.category, min: params.min?.toString(), max: params.max?.toString(), sort: params.sort === "new" ? undefined : params.sort, ...extra })) if (v) s.set(k, v);
    return `/products${s.size ? `?${s}` : ""}`;
  };
  const active = [params.category, params.min, params.max].filter((v) => v !== undefined).length;

  return (
    <div className="wrap catalogue">
      <div className="cat-head">
        <h1>{params.q ? <>Results for “{params.q}”</> : "Catalogue"}</h1>
        <p className="muted" role="status">{items.length ? `${items.length}${nextCursor ? "+" : ""} items` : "Nothing matches yet"}</p>
      </div>
      <div className="cat-body">
        <FilterDrawer active={active}>
          <form action="/products" className="stack filters">
            {params.q && <input type="hidden" name="q" value={params.q} />}
            <div className="field">
              <label htmlFor="f-category">Category</label>
              <select id="f-category" name="category" defaultValue={params.category ?? ""}>
                <option value="">All categories</option>
                {categories.map((c) => <option key={c.id} value={c.path}>{"\u00a0\u00a0".repeat(c.path.split("/").length - 1)}{c.name}</option>)}
              </select>
            </div>
            <div className="price-pair">
              <div className="field"><label htmlFor="f-min">Min (Rs)</label><input id="f-min" name="min" type="number" min={0} inputMode="numeric" defaultValue={params.min} /></div>
              <div className="field"><label htmlFor="f-max">Max (Rs)</label><input id="f-max" name="max" type="number" min={0} inputMode="numeric" defaultValue={params.max} /></div>
            </div>
            <div className="field">
              <label htmlFor="f-sort">Sort by</label>
              <select id="f-sort" name="sort" defaultValue={params.sort}>
                <option value="new">Newest first</option>
                <option value="price-asc">Price, low to high</option>
                <option value="price-desc">Price, high to low</option>
              </select>
            </div>
            <button className="btn">Apply filters</button>
            {active > 0 && <Link href={qs({ category: undefined, min: undefined, max: undefined })}>Clear filters</Link>}
          </form>
        </FilterDrawer>
        <div>
          <h2 className="sr-only">Products</h2>
          {items.length ? <ProductGrid items={items} preload={4} /> : (
            <div className="empty"><p>Try a shorter search or a wider price range.</p><Link className="btn" href="/products">Show everything</Link></div>
          )}
          <nav className="pager" aria-label="Pages">
            {params.cursor && <Link className="btn btn-ghost" href={qs({})}>Back to the first page</Link>}
            {nextCursor && <Link className="btn" href={qs({ cursor: nextCursor })} rel="next">Next page</Link>}
          </nav>
        </div>
      </div>
    </div>
  );
}
