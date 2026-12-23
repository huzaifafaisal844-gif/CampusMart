"use client";
// Interactive background: under the pointer the grey contour map is redrawn in red ink, like a survey lens.
// One fixed, viewport-sized layer with a CSS mask, so each frame repaints at most one screen. Mouse/trackpad only,
// off for reduced motion (see .ink-lens in globals.css), and it stops its frame loop as soon as it settles.
import { useEffect, useRef } from "react";

export function InkLens() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let x = -999, y = -999, tx = x, ty = y, alpha = 0, target = 0, raf = 0, idle = 0;
    const frame = () => {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14; alpha += (target - alpha) * 0.08;
      el.style.setProperty("--lx", `${x.toFixed(1)}px`);
      el.style.setProperty("--ly", `${y.toFixed(1)}px`);
      el.style.opacity = alpha.toFixed(3);
      const moving = Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3 || Math.abs(target - alpha) > 0.003;
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { raf ||= requestAnimationFrame(frame); };
    const onMove = (e: PointerEvent) => {
      if (x < -900) { x = e.clientX; y = e.clientY; }
      tx = e.clientX; ty = e.clientY; target = 1;
      clearTimeout(idle);
      idle = window.setTimeout(() => { target = 0; wake(); }, 1600);
      wake();
    };
    const onScroll = () => el.style.setProperty("--sy", `${-scrollY}px`);
    const onLeave = () => { target = 0; wake(); };
    onScroll();
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      removeEventListener("pointermove", onMove); removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf); clearTimeout(idle);
    };
  }, []);
  return <div ref={ref} className="ink-lens" aria-hidden="true" />;
}
