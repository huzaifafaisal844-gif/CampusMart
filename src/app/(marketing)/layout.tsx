import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

// Marketing pages (home, help): same chrome as the shop, but without the search bar so the opening breathes.
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (<><SiteHeader search={false} /><main id="main">{children}</main><SiteFooter /></>);
}
