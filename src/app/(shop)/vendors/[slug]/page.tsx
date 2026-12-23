import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVendor, getVendors } from "@/lib/queries";
import { ProductGrid } from "@/components/ProductCard";
import { ShopCover } from "@/components/ShopCover";

// ISR every 60 s, tagged "vendor:<slug>". Short links /s/<slug> are rewritten here by next.config.ts.
export const revalidate = 60;
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await getVendors()).map((v) => ({ slug: v.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = await getVendor((await params).slug);
  if (!v) return { title: "Shop not found" };
  return { title: v.name, description: v.description, alternates: { canonical: `/vendors/${v.slug}` }, openGraph: { title: v.name, description: v.description, ...(v.images[0] ? { images: [v.images[0]] } : {}) } };
}

export default async function Storefront({ params }: Props) {
  const v = await getVendor((await params).slug);
  if (!v) notFound();
  return (
    <div className="wrap catalogue">
      <header className="store-head">
        <ShopCover seed={v.slug} name={v.name} images={v.images} wide />
        <div className="store-id">
          <h1>{v.name}</h1>
          <p className="muted">{v.description}</p>
          <p className="num"><b>{v.productCount}</b> items{v.rating ? <> · <b>★ {v.rating.toFixed(1)}</b> average rating</> : null}</p>
        </div>
      </header>
      <h2 className="sr-only">Products</h2>
      {v.products.length ? <ProductGrid items={v.products} /> : <p className="muted">This shop has nothing listed right now.</p>}
    </div>
  );
}
