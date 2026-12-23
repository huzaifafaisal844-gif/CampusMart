import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getCategoryPage } from "@/lib/queries";
import { ProductGrid } from "@/components/ProductCard";
import { StencilArt } from "@/components/StencilArt";

// ISR: top-level categories are built ahead; deeper paths (books/engineering/mechanics) render on first request, then cache.
export const revalidate = 60;
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await getCategories()).filter((c) => c.parentId === null).map((c) => ({ path: [c.slug] }));
}

type Props = { params: Promise<{ path: string[] }> };
const toPath = (segs: string[]) => (segs.every((s) => /^[a-z0-9-]+$/.test(s)) ? segs.join("/") : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = toPath((await params).path);
  const data = path ? await getCategoryPage(path) : null;
  if (!data) return { title: "Category not found" };
  const description = `${data.category.name} from student sellers on CampusMart. Reserve online and collect on campus.`;
  return { title: data.category.name, description, alternates: { canonical: `/categories/${path}` }, openGraph: { title: data.category.name, description, ...(data.products[0]?.image ? { images: [data.products[0].image] } : {}) } };
}

export default async function CategoryPage({ params }: Props) {
  const segs = (await params).path;
  const path = toPath(segs);
  const data = path ? await getCategoryPage(path) : null;
  if (!data || !path) notFound();
  const all = await getCategories();
  const children = all.filter((c) => c.parentId === data.category.id);
  const total = all.find((c) => c.id === data.category.id)?.productCount ?? 0;

  return (
    <div className="wrap catalogue">
      <nav aria-label="Breadcrumb" className="crumbs">
        <ol>
          <li><Link href="/products">Catalogue</Link></li>
          {segs.map((s, i) => <li key={s}><Link href={`/categories/${segs.slice(0, i + 1).join("/")}`} aria-current={i === segs.length - 1 ? "page" : undefined}>{s.replace(/-/g, " ")}</Link></li>)}
        </ol>
      </nav>
      <header className="cat-banner">
        <StencilArt seed={`cat-${path}`} width={1200} height={260} density={1.3} maxLines={50} />
        <div><h1>{data.category.name}</h1><p className="muted num">{total} listed</p></div>
      </header>
      {children.length > 0 && (
        <ul className="chips" aria-label="Narrow down">
          {children.map((c) => <li key={c.id}><Link href={`/categories/${c.path}`}>{c.name} <span className="muted num">{c.productCount}</span></Link></li>)}
        </ul>
      )}
      <h2 className="sr-only">Products</h2>
      <ProductGrid items={data.products} preload={4} />
      {total > data.products.length && <p style={{ marginTop: "2rem" }}><Link className="btn" href={`/products?category=${path}`}>See all {total} in the catalogue</Link></p>}
    </div>
  );
}
