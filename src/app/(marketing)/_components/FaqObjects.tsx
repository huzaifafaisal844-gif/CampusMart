"use client";
// The "Before you reserve" cards each get a small lit 3D object (hourglass, magnifier, pin, coins).
// three.js is imported only when the band nears the screen, on wide screens with a mouse, and not on Save-Data.
// Phones and no-JS keep the plain text cards.
import { useEffect, useRef } from "react";

export function FaqObjects({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = ref.current!;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData || !matchMedia("(min-width: 900px) and (pointer: fine)").matches) return;
    let stop: (() => void) | undefined, dead = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("./FaqScene").then((m) => { if (!dead) stop = m.mountFaqScene(ul); });
    }, { rootMargin: "300px" });
    io.observe(ul);
    return () => { dead = true; io.disconnect(); stop?.(); };
  }, []);
  return <ul ref={ref} className="faq reveal-kids">{children}</ul>;
}
