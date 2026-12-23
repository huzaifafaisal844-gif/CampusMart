import Image from "next/image";
import { ViewTransition } from "react";
import Link from "next/link";
import { StencilArt } from "./StencilArt";
import { formatPrice } from "@/lib/money";
import type { ProductCard as Card } from "@/lib/queries";

export function Rating({ rating, count }: { rating: number | null; count: number }) {
  if (!count || rating === null) return <span className="stars">No reviews yet</span>;
  return <span className="stars" aria-label={`Rated ${rating} out of 5 from ${count} reviews`}>★ {rating.toFixed(1)} <span aria-hidden="true">({count})</span></span>;
}

export function ProductCard({ p, preload = false }: { p: Card; preload?: boolean }) {
  return (
    <article className="card">
      <div className="cover">
        {/* same name as the product page image, so the picture morphs from card to page */}
        <ViewTransition name={`product-${p.id}`}>
          {p.image
            ? <Image src={p.image} alt="" fill sizes="(max-width: 600px) 50vw, 300px" loading={preload ? "eager" : "lazy"} fetchPriority={preload ? "high" : "auto"} decoding={preload ? "sync" : "async"} />
            : <StencilArt seed={`p${p.id}`} density={0.55} maxLines={12} />}
        </ViewTransition>
        <span className="price-tag num">{formatPrice(p.priceCents)}</span>
      </div>
      <div className="body">
        <h3><Link href={`/products/${p.id}`}>{p.title}</Link></h3>
        <p className="muted" style={{ fontSize: ".9rem" }}>{p.vendorName}</p>
        <div className="meta">
          <Rating rating={p.rating} count={p.reviewCount} />
          <span className="go" aria-hidden="true">Reserve →</span>
        </div>
      </div>
    </article>
  );
}

// `preload`: how many leading cards are above the fold (their picture is the page's LCP), so fetch them first.
export function ProductGrid({ items, preload = 0 }: { items: Card[]; preload?: number }) {
  return <div className="grid">{items.map((p, i) => <ProductCard key={p.id} p={p} preload={i < preload} />)}</div>;
}

export function GridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="card" aria-hidden="true">
          <div className="cover sk" />
          <div className="body"><div className="sk" style={{ height: 18, width: "80%" }} /><div className="sk" style={{ height: 14, width: "50%" }} /><div className="sk" style={{ height: 18, width: "30%", marginTop: 12 }} /></div>
        </div>
      ))}
    </div>
  );
}
