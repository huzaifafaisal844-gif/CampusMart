import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { StencilArt } from "@/components/StencilArt";

export default function NotFound() {
  return (
    <>
      <SiteHeader search={false} />
      <main id="main" className="wrap empty">
        <StencilArt seed="404" width={900} height={200} density={1.2} maxLines={30} className="nf-art" />
        <h1>Nothing on this shelf</h1>
        <p className="muted">The page you asked for doesn&apos;t exist, or isn&apos;t yours to see.</p>
        <Link className="btn" href="/products">Go to the catalogue</Link>
      </main>
    </>
  );
}
