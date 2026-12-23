import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense, ViewTransition } from "react";
import { notFound } from "next/navigation";
import { getPopularProductIds, getProduct, getReviews } from "@/lib/queries";
import { formatPrice } from "@/lib/money";
import { StencilArt } from "@/components/StencilArt";
import { Rating } from "@/components/ProductCard";
import { StockBadge } from "./_components/StockBadge";
import { ReserveForm } from "./_components/ReserveForm";
import { WishlistButton } from "./_components/WishlistButton";
import { ReviewForm } from "./_components/ReviewForm";

// loading.tsx here shows a skeleton on client navigation to a product that isn't cached yet; reviews stream in their own Suspense below.
// ISR + on-demand: the 100 most-ordered products are built ahead; the rest render on first request.
// Data is tagged "product:<id>", so a vendor's edit or "Publish now" refreshes this page.
export const revalidate = 60;
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await getPopularProductIds(100)).map((id) => ({ id: String(id) }));
}

type Props = { params: Promise<{ id: string }> };
const parseId = (s: string) => (/^\d{1,9}$/.test(s) ? Number(s) : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const p = id ? await getProduct(id) : null;
  if (!p) return { title: "Product not found" };
  const description = `${p.title} from ${p.vendorName}, ${formatPrice(p.priceCents)}. Reserve on CampusMart and collect on campus.`;
  return {
    title: p.title, description,
    alternates: { canonical: `/products/${p.id}` },
    openGraph: { title: p.title, description, type: "website", ...(p.images[0] ? { images: [p.images[0]] } : {}) },
  };
}

async function Reviews({ id }: { id: number }) {
  const reviews = await getReviews(id);
  if (!reviews.length) return <p className="muted">No reviews yet.</p>;
  return (
    <ol className="reviews">
      {reviews.map((r) => (
        <li key={r.id}>
          <p><span aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}<span className="dim">{"★".repeat(5 - r.rating)}</span></span> <b>{r.author}</b> <span className="muted">· {r.createdAt}</span></p>
          <p>{r.body}</p>
        </li>
      ))}
    </ol>
  );
}

export default async function ProductPage({ params }: Props) {
  const id = parseId((await params).id);
  const p = id ? await getProduct(id) : null;
  if (!p) notFound();

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.title, description: p.description,
    sku: String(p.id), url: `${site}/products/${p.id}`, brand: { "@type": "Brand", name: p.vendorName },
    ...(p.images.length ? { image: p.images.map((i) => site + i) } : {}),
    offers: { "@type": "Offer", priceCurrency: "PKR", price: (p.priceCents / 100).toFixed(2), availability: `https://schema.org/${p.stock > 0 ? "InStock" : "OutOfStock"}`, seller: { "@type": "Organization", name: p.vendorName } },
    ...(p.reviewCount && p.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviewCount } } : {}),
  };
  const crumbs = p.categoryPath.split("/");

  return (
    <div className="wrap product">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="crumbs">
        <ol>
          <li><Link href="/products">Catalogue</Link></li>
          {crumbs.map((c, i) => <li key={c}><Link href={`/categories/${crumbs.slice(0, i + 1).join("/")}`}>{c.replace(/-/g, " ")}</Link></li>)}
        </ol>
      </nav>
      <div className="product-main">
        <div className="product-media">
          {p.images.length ? (
            <>
              <ViewTransition name={`product-${p.id}`}>
                <Image src={p.images[0]} alt={p.title} width={1200} height={900} preload fetchPriority="high" decoding="sync" sizes="(max-width: 860px) 100vw, 55vw" />
              </ViewTransition>
              {p.images.length > 1 && (
                <ul className="thumbs">{p.images.slice(1).map((src, i) => <li key={src}><Image src={src} alt={`${p.title}, photo ${i + 2}`} width={160} height={120} /></li>)}</ul>
              )}
            </>
          ) : (
            <StencilArt seed={`p${p.id}`} width={800} height={600} density={0.9} maxLines={34} label={`Generated cover for ${p.title}`} />
          )}
        </div>
        <div className="product-info">
          <h1>{p.title}</h1>
          <p className="product-price num">{formatPrice(p.priceCents)}</p>
          <p>Sold by <Link href={`/vendors/${p.vendorSlug}`}>{p.vendorName}</Link> · <Rating rating={p.rating} count={p.reviewCount} /></p>
          <StockBadge id={p.id} initial={p.stock} />
          <div className="buy-row">
            <ReserveForm productId={p.id} />
            <WishlistButton productId={p.id} />
          </div>
          <p className="muted small">Reserving holds the item for three days. You pay the seller when you collect it.</p>
          <div className="desc"><h2 className="h-small">About this item</h2><p>{p.description}</p></div>
        </div>
      </div>
      <section className="product-reviews" aria-labelledby="reviews">
        <h2 id="reviews">Reviews</h2>
        {/* Streamed: the product shell is sent first, reviews arrive when their query finishes. */}
        <Suspense fallback={<div className="stack" aria-busy="true">{[1, 2, 3].map((i) => <div key={i} className="sk" style={{ height: 48 }} />)}</div>}>
          <Reviews id={p.id} />
        </Suspense>
        <details className="write-review">
          <summary>Write a review</summary>
          <ReviewForm productId={p.id} />
        </details>
      </section>
    </div>
  );
}
