import Image from "next/image";
import Link from "next/link";
import { getCategories, getFeatured, getVendors } from "@/lib/queries";
import { ProductGrid } from "@/components/ProductCard";
import { ShopCover } from "@/components/ShopCover";
import { Carousel } from "@/components/Carousel";
import { formatPrice } from "@/lib/money";
import { HeroStage } from "./_components/HeroStage";
import { Parallax } from "./_components/Parallax";
import { ReserveRoute } from "./_components/ReserveRoute";
import { FaqObjects } from "./_components/FaqObjects";

// ISR: rebuilt at most once a minute; product edits also drop the "products" tag.
export const revalidate = 60;

// Where each poster is pinned on the board: position, tilt, parallax depth.
const PINS = [
  { left: "3%", top: "4%", r: "-5deg", d: 6 }, { left: "52%", top: "3%", r: "4deg", d: 10 },
  { left: "12%", top: "50%", r: "3deg", d: 14 },
];

// Help links, each with the 3D object drawn for it on wide screens (FaqScene.ts).
const FAQ = [
  ["/help/orders/reserving", "How long is an item held?", "hourglass"],
  ["/help/orders/refunds", "What if it isn't as described?", "magnifier"],
  ["/help/account/safety", "Where do I meet the seller?", "pin"],
  ["/help/selling/fees", "Does selling cost anything?", "coins"],
] as const;

export default async function Home() {
  const [featured, categories, vendors] = await Promise.all([getFeatured(), getCategories(), getVendors()]);
  // Every leaf shelf (Calculus, Hoodies, Repairs...), each with its own catalogue picture.
  const byId = new Map(categories.map((c) => [c.id, c]));
  const shelves = categories.filter((c) => c.parentId !== null && !categories.some((k) => k.parentId === c.id));
  const shops = [...vendors].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.productCount - a.productCount).slice(0, 4);
  const example = featured[0];
  // One poster per category, so the board never shows two of the same picture.
  const pinned = featured.filter((p, i, all) => p.image && all.findIndex((q) => q.image?.split("-")[0] === p.image!.split("-")[0]) === i).slice(0, PINS.length);

  return (
    <>
      <section className="hero wrap">
        <h1 className="hero-title">Buy and sell on campus.</h1>
        <Parallax className="hero-work board">
          {pinned.map((p, i) => (
            <Link key={p.id} href={`/products/${p.id}`} className="poster"
              style={{ left: PINS[i].left, top: PINS[i].top, ["--r" as string]: PINS[i].r, ["--d" as string]: PINS[i].d, ["--i" as string]: i }}>
              <span className={i % 2 ? "tape" : "pin"} aria-hidden="true" />
              <Image src={p.image!} alt="" width={400} height={300} sizes="(max-width: 860px) 45vw, 260px" preload={i === 0} />
              <b>{p.title}</b>
              <span className="num">{formatPrice(p.priceCents)}</span>
            </Link>
          ))}
          <p className="note">{vendors.length} student shops. Reserve now, pay when you collect.</p>
        </Parallax>
        <p className="hero-context">
          Second-hand textbooks, calculators, society merch and tutoring from students who sell here.
          Reserve online, then pay and collect on campus.
        </p>
        <div className="hero-action">
          <Link className="btn btn-red" href="/products"><span>Browse the catalogue</span></Link>
          <Link className="btn btn-ghost" href="/register?role=vendor">Open a shop</Link>
        </div>
      </section>

      <section className="wrap band" aria-labelledby="cats">
        <h2 id="cats">Start with a shelf</h2>
        <Carousel label="Shelves">
          {shelves.map((c, i) => (
            <li key={c.id}>
              <Link href={`/categories/${c.path}`} className="shelf">
                <Image src={`/catalog/${c.slug}-${i % 4}.jpg`} alt="" width={400} height={300} sizes="(max-width: 600px) 70vw, 260px" />
                <span className="shelf-label">
                  <span><span className="shelf-parent">{byId.get(c.parentId!)?.name}</span><span className="shelf-name">{c.name}</span></span>
                  <span className="muted num">{c.productCount}</span>
                </span>
              </Link>
            </li>
          ))}
        </Carousel>
      </section>

      {example && (
        <ReserveRoute title={example.title} price={formatPrice(example.priceCents)}
          priceRs={Math.round(example.priceCents / 100)} href={`/products/${example.id}`} />
      )}

      <section className="wrap band" aria-labelledby="new">
        <div className="band-head reveal">
          <h2 id="new">Just listed</h2>
          <Link href="/products">See everything</Link>
        </div>
        <div className="reveal-kids-grid"><ProductGrid items={featured} /></div>
      </section>

      <section className="wrap band" aria-labelledby="shops">
        <div className="band-head reveal">
          <h2 id="shops">Shops students rate</h2>
          <Link href="/vendors">All {vendors.length} shops</Link>
        </div>
        <ul className="shop-row reveal-kids">
          {shops.map((v) => (
            <li key={v.id}>
              <Link href={`/vendors/${v.slug}`} className="shop-tile">
                <ShopCover seed={v.slug} name={v.name} images={v.images} />
                <span className="shop-name">{v.name}</span>
                <span className="muted num">{v.productCount} items{v.rating ? ` · ★ ${v.rating.toFixed(1)}` : ""}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap band sell reveal" aria-labelledby="sell">
        <div>
          <h2 id="sell">Run a society stall? Sell here.</h2>
          <p className="muted">
            List items with photos, see reservations as they come in, and mark orders collected.
            New shops go live once the Student Affairs Office approves them.
          </p>
          <Link className="btn" href="/register?role=vendor" style={{ marginTop: "1.5rem" }}>Open a shop</Link>
        </div>
        <HeroStage>
          <div className="stack-still"><Image src="/catalog/software-1.jpg" alt="" width={400} height={300} style={{ borderRadius: 8, width: "70%", height: "auto" }} /></div>
        </HeroStage>
      </section>

      <section className="wrap band" aria-labelledby="faq">
        <h2 id="faq" className="reveal">Before you reserve</h2>
        <FaqObjects>
          {FAQ.map(([href, q, obj]) => (
            <li key={href}><Link href={href} className="faq-card"><span className="faq-art" data-obj={obj} /><span>{q}</span></Link></li>
          ))}
        </FaqObjects>
      </section>
    </>
  );
}
