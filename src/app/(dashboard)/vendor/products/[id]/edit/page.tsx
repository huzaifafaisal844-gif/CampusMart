import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, products, productImages } from "@/db";
import { vendorContext } from "../../../_components/guard";
import { NotApproved } from "../../../_components/NotApproved";
import { ProductForm } from "../../../_components/ProductForm";
import { leafAndAll } from "../../../_components/categories";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { vendor, approved } = await vendorContext(`/vendor/products/${id}/edit`);
  if (!vendor || !approved) return <NotApproved status={vendor?.status} />;
  if (!/^\d{1,9}$/.test(id)) notFound();
  // Ownership check in the query itself: another vendor's product id is a 404.
  const [p] = await db.select().from(products).where(and(eq(products.id, Number(id)), eq(products.vendorId, vendor.id)));
  if (!p) notFound();
  const images = await db.select({ url: productImages.url }).from(productImages).where(eq(productImages.productId, p.id)).orderBy(asc(productImages.position));
  return (
    <div className="stack">
      <div className="band-head" style={{ marginBottom: 0 }}><h1 className="area-title">Edit product</h1><Link href={`/products/${p.id}`}>View public page</Link></div>
      {images.length > 0 && <ul className="thumbs">{images.map((i) => <li key={i.url}><Image src={i.url} alt="" width={120} height={90} /></li>)}</ul>}
      <ProductForm categories={await leafAndAll()} initial={{ id: p.id, title: p.title, description: p.description, price: p.priceCents / 100, stock: p.stock, categoryId: p.categoryId, status: p.status, images: images.map((i) => i.url) }} />
    </div>
  );
}
