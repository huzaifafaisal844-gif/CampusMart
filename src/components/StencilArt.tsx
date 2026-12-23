import { marginDrift } from "@/lib/art";

type Props = { seed: string | number; width?: number; height?: number; density?: number; maxLines?: number; stroke?: number; label?: string; className?: string };

/** Server-rendered generative cover ("Margin Drift"). Decorative unless a label is given. */
export function StencilArt({ seed, width = 400, height = 300, density = 0.7, maxLines = 18, stroke, label, className = "" }: Props) {
  const art = marginDrift(seed, { width, height, density, maxLines });
  const w = stroke ?? Math.max(width, height) / 130;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" className={`art ${className}`}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {art.paths.map((d, i) => (
        <path key={i} d={d} strokeWidth={art.accent.includes(i) ? w * 1.6 : w}
          strokeDasharray={`${art.bridge * 6} ${art.bridge}`} className={art.accent.includes(i) ? "accent" : undefined} />
      ))}
    </svg>
  );
}
