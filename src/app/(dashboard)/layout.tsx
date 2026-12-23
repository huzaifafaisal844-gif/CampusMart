import { SiteHeader } from "@/components/SiteHeader";

// Signed-in areas. Everything under here reads cookies, so it is rendered per request (SSR) and never cached.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (<><SiteHeader search={false} /><main id="main" className="wrap">{children}</main></>);
}
