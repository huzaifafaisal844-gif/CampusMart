"use client";
// Pinned scroll stage: the route from "reserve" to "collect" draws itself as you scroll.
// Without JS (or before hydration) the route is fully drawn and every step is listed, so nothing is ever blank.
import Link from "next/link";
import { useEffect, useRef } from "react";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - (1 - t) ** 3;

// One leg per step; each ends at that step's station.
const LEGS = [
  "M60 560 C 120 520, 150 430, 220 390",
  "M220 390 C 290 340, 330 180, 470 170",
  "M470 170 C 610 160, 560 420, 720 420",
  "M720 420 C 850 420, 820 220, 930 200",
];
const STATIONS = [[220, 390], [470, 170], [720, 420], [930, 200]];
// Scroll window the legs draw in: a little slack at each end to arrive and leave.
const WINDOW = [0.06, 0.9];

export function ReserveRoute({ title, price, priceRs, href }: { title: string; price: string; priceRs: number; href: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const legs = [...el.querySelectorAll<SVGPathElement>(".route-legs path")];
    const lengths = legs.map((p) => p.getTotalLength());
    const rider = el.querySelector<SVGGElement>(".route-rider")!;
    const steps = [...el.querySelectorAll<HTMLLIElement>(".route-steps li")];
    const hours = el.querySelector<HTMLElement>(".ro-hours")!;
    const paid = el.querySelector<HTMLElement>(".ro-paid")!;
    el.dataset.live = "";
    let current = -1, raf = 0;

    const render = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const u = clamp((p - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * legs.length;
      const active = Math.min(legs.length - 1, Math.floor(u));
      legs.forEach((path, i) => {
        const k = ease(clamp(u - i));
        path.style.strokeDashoffset = String(1 - k);
        if (i === active) {
          const pt = path.getPointAtLength(lengths[i] * k);
          rider.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
        }
      });
      hours.textContent = String(Math.round(ease(clamp(u - 1)) * 72));
      paid.textContent = "Rs " + Math.round(ease(clamp(u - 3)) * priceRs).toLocaleString("en-US");
      if (active !== current) {
        current = active;
        steps.forEach((s, i) => s.toggleAttribute("data-on", i === active));
        el.querySelectorAll(".route-stations g").forEach((g, i) => g.toggleAttribute("data-on", i <= active));
      }
    };
    const onScroll = () => { raf ||= requestAnimationFrame(render); };
    render();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, [priceRs]);

  return (
    <section ref={ref} className="route" aria-labelledby="route-title">
      <div className="route-pin wrap">
        <div className="route-copy">
          <h2 id="route-title">From tap to pick-up</h2>
          <p className="route-lede">
            Reserve the <Link href={href}>{title}</Link> for <span className="hl">{price}</span>. Here&apos;s what happens next.
          </p>
          <ol className="route-steps">
            <li data-n="1"><b>Tap reserve</b><span>The last unit is locked in one database update, so two people never get the same item.</span></li>
            <li data-n="2"><b>Held for three days</b><span>Nobody else can reserve it for 72 hours. Cancel and it goes back on the shelf.</span></li>
            <li data-n="3"><b>Walk over</b><span>Pick-up is on campus: the library gate, the cafeteria or the society room.</span></li>
            <li data-n="4"><b>Pay when you collect</b><span>Check it first, then pay the seller. Nothing is charged online.</span></li>
          </ol>
          <p className="route-readout" aria-hidden="true">
            Held <span className="ro-hours">72</span> h · Paid <span className="ro-paid">{price}</span>
          </p>
          <Link href="/help/orders/reserving" className="muted">How reserving works</Link>
        </div>

        <svg className="route-map" viewBox="0 0 1000 620" role="img" aria-label="A route from your room to the seller's stall, through four stops.">
          <g className="route-blocks" aria-hidden="true">
            <rect x="300" y="430" width="170" height="110" rx="6" />
            <rect x="560" y="40" width="200" height="90" rx="6" />
            <rect x="800" y="235" width="170" height="170" rx="6" />
            <text x="385" y="492">Hostel B</text><text x="660" y="92">Labs</text><text x="885" y="330">Library</text><text x="885" y="358" className="small">gate stall</text>
          </g>
          <g fill="none" stroke="var(--ink)" strokeOpacity=".22" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round">
            {LEGS.map((d) => <path key={d} d={d} />)}
          </g>
          <g className="route-legs" fill="none" strokeWidth="7" strokeLinecap="round">
            {LEGS.map((d) => <path key={d} d={d} pathLength={1} strokeDasharray="1 1" />)}
          </g>
          <circle cx="60" cy="560" r="9" fill="var(--ink)" />
          <text className="route-you" x="80" y="590">You</text>
          <g className="route-stations">
            {STATIONS.map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r="34" /><text y="9">{i + 1}</text>
              </g>
            ))}
          </g>
          <g className="route-rider" transform="translate(930 200)" aria-hidden="true">
            <circle r="20" fill="var(--red)" opacity=".25" /><circle r="9" fill="var(--red)" stroke="#fff" strokeWidth="3" />
          </g>
        </svg>
      </div>
    </section>
  );
}
