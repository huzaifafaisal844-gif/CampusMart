import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="wrap foot-grid">
        <div>
          <p style={{ fontWeight: 760, fontSize: "1.25rem" }}>CampusMart</p>
          <p className="muted" style={{ maxWidth: "36ch", marginTop: ".4rem" }}>
            Run for the Student Affairs Office. Reserve online, pay and collect on campus.
          </p>
        </div>
        <div><h2>Shop</h2><ul><li><Link href="/products">Catalogue</Link></li><li><Link href="/categories/books">Textbooks</Link></li><li><Link href="/vendors">All shops</Link></li></ul></div>
        <div><h2>Sell</h2><ul><li><Link href="/register?role=vendor">Open a shop</Link></li><li><Link href="/vendor/dashboard">Vendor dashboard</Link></li><li><Link href="/help/selling/fees">Fees</Link></li></ul></div>
        <div><h2>Help</h2><ul><li><Link href="/help/orders/reserving">How reserving works</Link></li><li><Link href="/help/orders/refunds">Refunds</Link></li><li><Link href="/help">All topics</Link></li></ul></div>
      </div>
    </footer>
  );
}
