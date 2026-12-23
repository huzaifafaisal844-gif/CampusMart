import Image from "next/image";
import { hashString, mulberry32 } from "@/lib/rand";

// Stall colours, same spot inks as the catalogue art: [awning stripe, wall, counter].
const STALLS = [
  ["#0078bf", "#ffe680", "#15171a"], ["#ff48b0", "#e6f0f5", "#0078bf"], ["#00838a", "#ffd9ec", "#15171a"],
  ["#b5301a", "#fff4d6", "#006d73"], ["#15171a", "#c8ecea", "#c2186b"], ["#ffd400", "#2c3a8c", "#b5301a"],
];

/** A shop drawn as a market stall: striped awning, a sign with its initials, and its own products pinned up. */
export function ShopCover({ seed, name, images, wide = false }: { seed: string; name: string; images: (string | null)[]; wide?: boolean }) {
  const rand = mulberry32(hashString(seed));
  const [stripe, wall, counter] = STALLS[hashString(seed) % STALLS.length];
  const pics = images.filter((s): s is string => !!s).slice(0, wide ? 4 : 3);
  const initials = name.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className={wide ? "shop-cover wide" : "shop-cover"} role="img" aria-label={`${name}'s stall`}
      style={{ ["--stripe" as string]: stripe, ["--wall" as string]: wall, ["--counter" as string]: counter }}>
      <span className="awning" />
      <span className="sign"><span>{initials || "CM"}</span></span>
      {pics.map((src, i) => (
        <span key={i} className="stall-pic"
          style={{ left: `${((i + 0.5) / pics.length) * 100}%`, ["--r" as string]: `${(rand() * 10 - 5).toFixed(1)}deg`, ["--y" as string]: `${(rand() * 8).toFixed(1)}%` }}>
          <Image src={src} alt="" width={240} height={180} sizes={wide ? "200px" : "120px"} />
        </span>
      ))}
      <span className="counter" />
    </div>
  );
}
