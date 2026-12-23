"use client";
// Client: reads/writes the query string and shows live suggestions from /api/products.
import { useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formatPrice } from "@/lib/money";

type Hit = { id: number; title: string; priceCents: number; vendorName: string };

export function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const listId = useId();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Keep the box in step with back/forward navigation (adjusting state during render, not in an effect).
  const urlQ = params.get("q") ?? "";
  const [seenQ, setSeenQ] = useState(urlQ);
  if (urlQ !== seenQ) { setSeenQ(urlQ); setValue(urlQ); }

  function update(q: string) {
    setValue(q);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (pathname === "/products") {
        const next = new URLSearchParams(params);
        if (q) next.set("q", q); else next.delete("q");
        next.delete("cursor");
        // replace, not push: typing doesn't fill the back button with one entry per keystroke
        router.replace(`/products?${next}`, { scroll: false });
      }
      if (q.trim().length < 2) return setHits([]);
      const res = await fetch(`/api/products?q=${encodeURIComponent(q)}`);
      if (res.ok) setHits(((await res.json()).items as Hit[]).slice(0, 6));
    }, 300);
  }

  return (
    <form role="search" className="search" action="/products"
      onSubmit={(e) => { e.preventDefault(); setOpen(false); router.push(`/products?q=${encodeURIComponent(value)}`); }}>
      <label htmlFor="q" className="sr-only">Search CampusMart</label>
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.2" /></svg>
      <input id="q" name="q" type="search" autoComplete="off" role="combobox" aria-autocomplete="list" value={value} placeholder="Search textbooks, calculators, hoodies, tutoring"
        aria-controls={listId} aria-expanded={open && hits.length > 0}
        onChange={(e) => { update(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)} />
      {open && hits.length > 0 && (
        <ul className="suggest" id={listId} aria-label="Suggestions">
          {hits.map((h) => (
            <li key={h.id}><Link href={`/products/${h.id}`}><span>{h.title}<span className="muted"> · {h.vendorName}</span></span><span className="price">{formatPrice(h.priceCents)}</span></Link></li>
          ))}
        </ul>
      )}
    </form>
  );
}

export function SearchFallback() {
  return (
    <div className="search">
      <input type="search" disabled aria-label="Search CampusMart" placeholder="Search textbooks, calculators, hoodies, tutoring" />
    </div>
  );
}
