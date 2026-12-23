/* "Margin Drift": seeded flow-field streamlines, evenly spaced (Jobard–Lefer style),
   drawn as stencil strokes with bridges. Pure function -> SVG path data, so it renders on
   the server with no client JavaScript. Same seed, same picture. */
import { hashString, mulberry32 } from "./rand";

export type ArtOptions = { width: number; height: number; density?: number; maxLines?: number };
export type Art = { paths: string[]; accent: number[]; bridge: number };

function valueNoise(seed: number) {
  const rnd = mulberry32(seed);
  const perm = Array.from({ length: 256 }, () => rnd());
  const at = (x: number, y: number) => perm[(((x * 73856093) ^ (y * 19349663)) >>> 0) & 255];
  const s = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = s(x - xi), yf = s(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

export function marginDrift(seedKey: string | number, { width, height, density = 1, maxLines = 40 }: ArtOptions): Art {
  const seed = hashString(String(seedKey));
  const rnd = mulberry32(seed ^ 0x9e3779b9);
  const noise = valueNoise(seed);
  const scale = 0.004 + rnd() * 0.004;          // field zoom
  const swirl = 1.4 + rnd() * 2.2;              // how far the field bends
  const bias = rnd() * Math.PI * 2;             // prevailing direction, like a margin's slant
  const sep = Math.max(width, height) / (16 * density);
  const step = sep / 3;
  const cols = Math.ceil(width / sep) + 1, rows = Math.ceil(height / sep) + 1;
  const grid: [number, number][][] = Array.from({ length: cols * rows }, () => []);
  const cell = (x: number, y: number) => Math.floor(x / sep) + Math.floor(y / sep) * cols;
  const free = (x: number, y: number, d: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    const cx = Math.floor(x / sep), cy = Math.floor(y / sep);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) {
      if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
      for (const [px, py] of grid[i + j * cols]) if ((px - x) ** 2 + (py - y) ** 2 < d * d) return false;
    }
    return true;
  };
  const angle = (x: number, y: number) => bias + (noise(x * scale, y * scale) - 0.5) * swirl * Math.PI;

  const trace = (x0: number, y0: number) => {
    const half = (dir: 1 | -1) => {
      const pts: [number, number][] = [];
      let x = x0, y = y0;
      for (let k = 0; k < 160; k++) {
        const a = angle(x, y);
        x += Math.cos(a) * step * dir; y += Math.sin(a) * step * dir;
        if (!free(x, y, sep * 0.5)) break;
        pts.push([x, y]);
      }
      return pts;
    };
    return [...half(-1).reverse(), [x0, y0] as [number, number], ...half(1)];
  };

  const lines: [number, number][][] = [];
  const queue: [number, number][] = [[rnd() * width, rnd() * height]];
  let tries = 0;
  while (lines.length < maxLines && tries++ < 600) {
    const seedPt = queue.length ? queue.shift()! : [rnd() * width, rnd() * height] as [number, number];
    if (!free(seedPt[0], seedPt[1], sep)) continue;
    const line = trace(seedPt[0], seedPt[1]);
    if (line.length < 6) continue;
    lines.push(line);
    for (const p of line) grid[cell(p[0], p[1])]?.push(p);
    // new seeds sit one separation away on either side of the line
    for (let k = 0; k < line.length; k += 4) {
      const [x, y] = line[k], a = angle(x, y) + Math.PI / 2;
      queue.push([x + Math.cos(a) * sep, y + Math.sin(a) * sep], [x - Math.cos(a) * sep, y - Math.sin(a) * sep]);
    }
  }
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const paths = lines.map((l) => "M" + l.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L"));
  // the two longest lines carry the accent: the one sentence somebody underlined in red
  const accent = lines.map((l, i) => [l.length, i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => i);
  return { paths, accent, bridge: Math.round(sep * (0.18 + rnd() * 0.2)) };
}
