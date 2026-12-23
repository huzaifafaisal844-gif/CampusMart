import type { Metadata } from "next";
import { vendorContext } from "../../_components/guard";
import { NotApproved } from "../../_components/NotApproved";
import { ProductForm } from "../../_components/ProductForm";
import { leafAndAll } from "../../_components/categories";

export const metadata: Metadata = { title: "New product" };

export default async function NewProduct() {
  const { vendor, approved } = await vendorContext("/vendor/products/new");
  if (!vendor || !approved) return <div className="stack"><h1 className="area-title">New product</h1><NotApproved status={vendor?.status} /></div>;
  return (
    <div className="stack">
      <h1 className="area-title">New product</h1>
      <ProductForm categories={await leafAndAll()} initial={{ title: "", description: "", price: 0, stock: 1, status: "published", images: [] }} />
    </div>
  );
}
