"use client";
// Loads the 3D books only once their band scrolls into view, and not on Save-Data.
// Until then (and on reduced data) the server-rendered still stays, so three.js never blocks the first paint.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const HeroBooks = dynamic(() => import("./HeroBooks"), { ssr: false });

export function HeroStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData || !ref.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className="sell-stage">{on ? <HeroBooks /> : children}</div>;
}
