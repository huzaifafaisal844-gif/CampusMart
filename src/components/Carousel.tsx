"use client";
// A native horizontal scroller (scroll-snap) with Previous/Next buttons and arrow keys.
// The items stay ordinary links in a list, so it still works as a plain scrolling row without JS.
import { useRef } from "react";

export function Carousel({ label, children }: { label: string; children: React.ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const step = (dir: number) => {
    const el = track.current!;
    const item = el.firstElementChild as HTMLElement | null;
    const by = item ? item.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0") : el.clientWidth;
    // Move by whole cards, about a screenful at a time.
    el.scrollBy({ left: dir * by * Math.max(1, Math.floor(el.clientWidth / by)), behavior: "smooth" });
  };
  return (
    <div className="carousel">
      <ul ref={track} className="carousel-track" aria-label={label}
        onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); } }}>
        {children}
      </ul>
      <div className="carousel-nav">
        <button type="button" onClick={() => step(-1)} aria-label="Previous">←</button>
        <button type="button" onClick={() => step(1)} aria-label="Next">→</button>
      </div>
    </div>
  );
}
