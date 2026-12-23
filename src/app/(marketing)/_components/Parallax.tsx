"use client";
// Feeds the pointer position to CSS (--mx, --my); each poster moves by its own depth (--d). No re-renders.
export function Parallax({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={className}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
        e.currentTarget.style.setProperty("--my", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
      }}
      onPointerLeave={(e) => { e.currentTarget.style.setProperty("--mx", "0"); e.currentTarget.style.setProperty("--my", "0"); }}>
      {children}
    </div>
  );
}
