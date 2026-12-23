import type { Metadata } from "next";
import Link from "next/link";
import { getVendors } from "@/lib/queries";
import { ShopCover } from "@/components/ShopCover";

export const revalidate = 60;
export const metadata: Metadata = { title: "Shops", description: "Every approved student shop and society stall on CampusMart.", alternates: { canonical: "/vendors" } };

export default async function Vendors() {
  const vendors = await getVendors();
  return (
    <div className="wrap catalogue">
      <div className="cat-head"><h1>Shops</h1><p className="muted num">{vendors.length} approved</p></div>
      <ul className="shop-row">
        {vendors.map((v) => (
          <li key={v.id}>
            <Link href={`/vendors/${v.slug}`} className="shop-tile">
              <ShopCover seed={v.slug} name={v.name} images={v.images} />
              <span className="shop-name">{v.name}</span>
              <span className="muted num">{v.productCount} items{v.rating ? ` · ★ ${v.rating.toFixed(1)}` : ""}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
