import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";
import { SearchBox, SearchFallback } from "./SearchBox";

// Static on purpose: no cookies() here, so cached pages stay cached. /account is guarded by the proxy.
export function SiteHeader({ search = true }: { search?: boolean }) {
  return (
    <header className="site-head" style={{ viewTransitionName: "site-header" }}>
      <a className="skip" href="#main">Skip to content</a>
      <div className="wrap head-row">
        <nav className="left" aria-label="Shop">
          <ul>
            <li><NavLink href="/products">Catalogue</NavLink></li>
            <li><NavLink href="/categories/books">Categories</NavLink></li>
            <li><NavLink href="/vendors">Shops</NavLink></li>
          </ul>
        </nav>
        <Link href="/" className="brand" rel="home"><Logo />CampusMart</Link>
        <nav className="right" aria-label="Account">
          <ul>
            <li className="wide"><NavLink href="/help">Help</NavLink></li>
            <li><NavLink href="/products" className="nav-link mobile-only">Browse</NavLink></li>
            <li><NavLink href="/account">Account</NavLink></li>
          </ul>
        </nav>
      </div>
      {search && (
        <div className="wrap head-search">
          <Suspense fallback={<SearchFallback />}><SearchBox /></Suspense>
        </div>
      )}
    </header>
  );
}
