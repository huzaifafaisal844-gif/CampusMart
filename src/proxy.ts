import { NextResponse, type NextRequest } from "next/server";
import { catalogueKey } from "@/lib/catalogue-key";

export function proxy(req: NextRequest) {
  const start = Date.now();
  const { pathname, search, searchParams } = req.nextUrl;

  // Catalogue: fold the query into the path so each search is a cached ISR page (see catalogue/[key]/page.tsx).
  if (pathname === "/products") {
    const res = NextResponse.rewrite(new URL(`/catalogue/${catalogueKey(searchParams)}`, req.url));
    res.headers.set("x-proxy-ms", String(Date.now() - start));
    return res;
  }

  // Optimistic check only (cookie present). Every protected page, action and handler re-checks
  // the session, role and ownership on the server; this just saves a round trip for signed-out users.
  if (!req.cookies.has("cm_session")) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("x-proxy-ms", String(Date.now() - start));
  return res;
}

export const config = { matcher: ["/products", "/account/:path*", "/vendor/:path*", "/admin/:path*"] };
