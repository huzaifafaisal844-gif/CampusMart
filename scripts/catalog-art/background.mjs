// Draws the site background: a seamless tile of survey-map contour lines (public/bg-contours.svg).
// The height field is a sum of waves with whole-number frequencies, so it wraps at the tile edge and the tile repeats without a seam.
// Run: node scripts/catalog-art/background.mjs
import { writeFileSync } from "node:fs";

const T = 960, N = 120, C = T / N;
let s = 7;
const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const waves = Array.from({ length: 9 }, (_, k) => {
  const f = 1 + (k % 3), g = Math.floor(rand() * 4) - 1;
  return { fx: f, fy: g || 2, a: 1 / (1 + k * 0.45), p: rand() * 6.283 };
});
const field = (x, y) => waves.reduce((v, w) => v + w.a * Math.sin(6.283 * (w.fx * x + w.fy * y) / T + w.p), 0);

const grid = [];
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) grid[j * (N + 1) + i] = field(i * C, j * C);
const at = (i, j) => grid[j * (N + 1) + i];
const lo = Math.min(...grid), hi = Math.max(...grid);

const r1 = (v) => Math.round(v * 10) / 10;
// Path data as whole pixels with relative steps ("M256 358l-7 2-1 1..."): about a third of absolute
// one-decimal coordinates, and the difference is invisible at 8% opacity. Keeps the tile off the LCP path.
const num = (out, n) => out + (n < 0 || /[lM]$/.test(out) ? "" : " ") + n;
function compact(line) {
  let [x, y] = line[0].map(Math.round), out = `M${x} ${y}l`;
  for (const p of line.slice(1)) {
    const [px, py] = p.map(Math.round);
    if (px === x && py === y) continue;
    out = num(num(out, px - x), py - y); [x, y] = [px, py];
  }
  return out;
}
const paths = { thin: [], index: [] };
const LEVELS = 22;
for (let l = 1; l < LEVELS; l++) {
  const iso = lo + ((hi - lo) * l) / LEVELS;
  const segs = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    const corner = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    const pts = [];
    for (let e = 0; e < 4; e++) {
      const a = v[e], b = v[(e + 1) % 4];
      if ((a < iso) !== (b < iso)) {
        const t = (iso - a) / (b - a), [x0, y0] = corner[e], [x1, y1] = corner[(e + 1) % 4];
        pts.push([r1((x0 + (x1 - x0) * t) * C), r1((y0 + (y1 - y0) * t) * C)]);
      }
    }
    if (pts.length === 2) segs.push(pts);
    if (pts.length === 4) segs.push([pts[0], pts[1]], [pts[2], pts[3]]);
  }
  // Join segments that share an end into polylines: a fraction of the file size of loose segments.
  const key = (p) => p.join(",");
  const ends = new Map();
  segs.forEach((sg, k) => sg.forEach((p) => (ends.get(key(p)) ?? ends.set(key(p), []).get(key(p))).push(k)));
  const used = new Set();
  for (let k = 0; k < segs.length; k++) {
    if (used.has(k)) continue;
    used.add(k);
    const line = [...segs[k]];
    for (const grow of [true, false]) {
      for (;;) {
        const tip = grow ? line.at(-1) : line[0];
        const next = (ends.get(key(tip)) ?? []).find((n) => !used.has(n));
        if (next === undefined) break;
        used.add(next);
        const [a, b] = segs[next];
        const p = key(a) === key(tip) ? b : a;
        if (grow) line.push(p); else line.unshift(p);
      }
    }
    if (line.length > 3) (l % 5 === 0 ? paths.index : paths.thin).push(compact(line));
  }
}

const svg = (stroke, thin, index) => `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 ${T} ${T}" fill="none" stroke="${stroke}" stroke-linecap="round" stroke-linejoin="round">` +
  `<path stroke-opacity="${thin}" stroke-width="1" d="${paths.thin.join("")}"/>` +
  `<path stroke-opacity="${index}" stroke-width="1.6" d="${paths.index.join("")}"/></svg>`;
// Pencil-grey tile for the page, and the same lines in red ink for the pointer lens (InkLens.tsx).
for (const [name, body] of [["bg-contours.svg", svg("#15171a", 0.08, 0.14)], ["bg-contours-ink.svg", svg("#b5301a", 0.55, 0.9)]]) {
  writeFileSync(new URL(`../../public/${name}`, import.meta.url), body);
  console.log(name, (body.length / 1024).toFixed(0), "KB");
}
