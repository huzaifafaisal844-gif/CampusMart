/* Product pictures for the catalogue, drawn as two-ink risograph prints: flat spot inks, halftone shading,
   paper grain and a slightly off-register key plate. One SVG per category variant, rasterised to JPG by
   render.mjs into public/catalog/. Regenerate with: npm run catalog:art */

// Real Risograph ink colours: the posters on a campus notice board are printed with these.
export const INK = {
  pink: "#ff48b0", yellow: "#ffd400", blue: "#0078bf", teal: "#00838a", red: "#ff665e", green: "#00a95c",
  orange: "#ff6c2f", federal: "#3d5588", burgundy: "#914e72", mint: "#82d8d5", sun: "#ffb511", black: "#222220",
};
const PAPER = ["#f6efe0", "#f3e7d3", "#eef0e8", "#f7e9e4"];

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const K = INK.black;
const key = (inner, dx = 3, dy = 2) => `<g transform="translate(${dx} ${dy})" style="mix-blend-mode:multiply">${inner}</g>`;
const line = (d, w = 6, c = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, fill, stroke = K, w = 6) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
const text = (x, y, s, size, fill = K, extra = "") => `<text x="${x}" y="${y}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;

// ---------- objects (each draws around 400,300 in an 800x600 frame) ----------
const BOOK_MOTIF = {
  mechanics: (c) => `<g stroke="${c}" stroke-width="7" fill="none"><circle cx="0" cy="0" r="38"/><circle cx="0" cy="0" r="12"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-7" y="-52" width="14" height="16" fill="${c}" transform="rotate(${i * 45})"/>`).join("")}<circle cx="64" cy="44" r="22"/></g>`,
  electrical: (c) => `<g stroke="${c}" stroke-width="7" fill="none" stroke-linejoin="round"><path d="M-80 0 H-45 l8 -18 l16 36 l16 -36 l16 36 l16 -36 l8 18 H80"/><path d="M-80 0 V40 H80 V0"/><circle cx="-80" cy="0" r="6" fill="${c}"/><circle cx="80" cy="0" r="6" fill="${c}"/></g>`,
  software: (c) => `${text(-78, 30, "{ }", 92, c)}${text(-62, 70, "&lt;/&gt;", 34, c)}`,
  calculus: (c) => `${text(-40, 52, "∫", 150, c)}${text(18, 18, "dx", 40, c)}`,
  physics: (c) => `<g stroke="${c}" stroke-width="6" fill="none"><ellipse rx="70" ry="24"/><ellipse rx="70" ry="24" transform="rotate(60)"/><ellipse rx="70" ry="24" transform="rotate(-60)"/></g><circle r="11" fill="${c}"/>`,
  chemistry: (c) => `<g stroke="${c}" stroke-width="7" fill="none"><path d="M0 -50 L43 -25 L43 25 L0 50 L-43 25 L-43 -25 Z"/><circle r="22"/><path d="M43 -25 L80 -45 M-43 25 L-80 45"/></g>`,
  humanities: (c) => `<g fill="${c}"><rect x="-60" y="-52" width="120" height="12"/><rect x="-66" y="44" width="132" height="12"/>${[-44, -15, 15, 44].map((x) => `<rect x="${x - 8}" y="-36" width="16" height="78"/>`).join("")}<path d="M-70 -54 L0 -82 L70 -54 Z"/></g>`,
};

function book(subject, a, b, label, r) {
  // 3/4 view hardcover: cover, spine, page block. Shading in halftone of ink b.
  const tilt = (r() - 0.5) * 10;
  const cover = "M250 150 L560 120 L590 440 L280 470 Z";
  const spine = "M250 150 L220 175 L250 495 L280 470 Z";
  const pages = "M280 470 L590 440 L566 462 L256 492 Z";
  const motif = BOOK_MOTIF[subject](K);
  return `<g transform="rotate(${tilt} 400 300)">
    <ellipse cx="420" cy="500" rx="210" ry="26" fill="url(#dots-b)" opacity=".9"/>
    ${shape(cover, a, "none")}${shape(spine, b, "none")}${shape(pages, "#fffaf0", "none")}
    <path d="${cover}" fill="url(#dots-b)" opacity=".35" clip-path="inset(0 0 60% 0)"/>
    <rect x="300" y="170" width="230" height="46" fill="${b}" transform="rotate(-5.5 415 193)"/>
    <g transform="translate(418 330) rotate(-5.5)">${motif}</g>
    ${key(`${shape(cover, "none")}${shape(spine, "none")}${shape(pages, "none")}
      ${line("M266 482 L576 452", 3)}${line("M272 476 L582 446", 3)}
      ${text(312, 204, label.toUpperCase(), 30, K, 'transform="rotate(-5.5 415 193)" letter-spacing="1"')}`)}
  </g>`;
}

function bookStack(subject, a, b, label, r) {
  // two closed books lying flat, the subject's book standing on top
  return `<g transform="translate(0 20)">
    ${shape("M200 450 h400 v48 h-400z", b, "none")}${shape("M226 402 h356 v48 h-356z", a, "none")}
    <path d="M226 402 h356 v18 h-356z" fill="url(#dots-b)" opacity=".5"/>
    ${key(`${shape("M200 450 h400 v48 h-400z", "none")}${shape("M226 402 h356 v48 h-356z", "none")}${line("M570 460 v28", 4)}${line("M556 412 v28", 4)}`)}
  </g><g transform="translate(96 44) scale(.75)">${book(subject, b, a, label, r).replace(/<ellipse[^>]*\/>/, "")}</g>`;
}

const objects = {
  calculators: (a, b) => `<ellipse cx="410" cy="520" rx="170" ry="22" fill="url(#dots-b)"/>
    ${shape("M290 70 h220 a26 26 0 0 1 26 26 v380 a26 26 0 0 1 -26 26 h-220 a26 26 0 0 1 -26 -26 v-380 a26 26 0 0 1 26 -26z", a, "none")}
    <rect x="296" y="104" width="208" height="84" rx="8" fill="#e6f0d8"/>${text(318, 168, "3.14159", 48, K)}
    ${Array.from({ length: 20 }, (_, i) => { const x = 300 + (i % 4) * 52, y = 214 + Math.floor(i / 4) * 54; return `<rect x="${x}" y="${y}" width="40" height="38" rx="8" fill="${i % 4 === 3 ? b : "#fffaf0"}"/>`; }).join("")}
    ${key(`${shape("M290 70 h220 a26 26 0 0 1 26 26 v380 a26 26 0 0 1 -26 26 h-220 a26 26 0 0 1 -26 -26 v-380 a26 26 0 0 1 26 -26z", "none")}<rect x="296" y="104" width="208" height="84" rx="8" fill="none" stroke="${K}" stroke-width="5"/>
      ${Array.from({ length: 20 }, (_, i) => { const x = 300 + (i % 4) * 52, y = 214 + Math.floor(i / 4) * 54; return `<rect x="${x}" y="${y}" width="40" height="38" rx="8" fill="none" stroke="${K}" stroke-width="4"/>`; }).join("")}
      ${text(316, 92, "fx-991", 20, K)}`)}`,
  laptops: (a, b) => `<ellipse cx="400" cy="500" rx="270" ry="24" fill="url(#dots-b)"/>
    ${shape("M230 110 h340 a14 14 0 0 1 14 14 v238 h-368 v-238 a14 14 0 0 1 14 -14z", a, "none")}
    <rect x="242" y="124" width="316" height="224" fill="#1f2a3a"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${262 + (i % 3) * 18}" y="${144 + i * 28}" width="${90 + ((i * 53) % 140)}" height="12" rx="6" fill="${i % 3 === 0 ? b : i % 3 === 1 ? INK.mint : "#fffaf0"}"/>`).join("")}
    ${shape("M180 362 h440 l40 90 h-520z", b, "none")}<path d="M220 380 h360 l22 50 h-404z" fill="url(#dots-a)" opacity=".7"/>
    ${key(`${shape("M230 110 h340 a14 14 0 0 1 14 14 v238 h-368 v-238 a14 14 0 0 1 14 -14z", "none")}${shape("M180 362 h440 l40 90 h-520z", "none")}${shape("M350 420 h100 l6 22 h-112z", "none", K, 4)}`)}`,
  accessories: (a, b) => `<ellipse cx="400" cy="480" rx="250" ry="24" fill="url(#dots-b)"/>
    ${shape("M200 180 h400 v250 h-400z", a, "none")}
    <rect x="340" y="250" width="110" height="110" fill="${K}"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${348 + i * 17}" y="236" width="8" height="14" fill="#fffaf0"/><rect x="${348 + i * 17}" y="360" width="8" height="14" fill="#fffaf0"/>`).join("")}
    ${Array.from({ length: 14 }, (_, i) => `<rect x="${220 + i * 26}" y="196" width="14" height="22" fill="${b}"/>`).join("")}
    <rect x="216" y="300" width="70" height="50" fill="#d9dde0"/><circle cx="545" cy="390" r="18" fill="${b}"/>
    ${key(`${shape("M200 180 h400 v250 h-400z", "none")}<rect x="216" y="300" width="70" height="50" fill="none" stroke="${K}" stroke-width="5"/>${line("M600 300 C700 300 690 470 740 520", 8)}${text(470, 420, "UNO", 26, K)}`)}`,
  hoodies: (a, b, r, label) => {
    const body = "M285 130 Q400 50 515 130 L615 190 L675 430 L605 450 L572 300 L575 520 L225 520 L228 300 L195 450 L125 430 L185 190 Z";
    return `<ellipse cx="400" cy="520" rx="230" ry="20" fill="url(#dots-b)"/>${shape(body, a, "none")}
      <path d="M300 145 Q400 230 500 145 Q400 110 300 145Z" fill="${b}"/><path d="M300 400 h200 l-20 70 h-160z" fill="url(#dots-b)"/>
      ${text(400, 330, label, 46, "#fffaf0", 'text-anchor="middle"')}
      ${key(`${shape(body, "none")}${line("M300 145 Q400 230 500 145")}${line("M300 400 h200 l-20 70 h-160z", 5)}${line("M380 190 v60 M420 190 v60", 4)}${line("M580 300 L580 470 M220 300 L220 470", 4)}`)}`;
  },
  tees: (a, b, r, label) => {
    const body = "M290 120 Q400 170 510 120 L640 180 L600 270 L550 250 L550 500 L250 500 L250 250 L200 270 L160 180 Z";
    return `<ellipse cx="400" cy="520" rx="200" ry="18" fill="url(#dots-b)"/>${shape(body, a, "none")}
      <circle cx="400" cy="320" r="70" fill="${b}"/>${text(400, 334, label, 34, "#fffaf0", 'text-anchor="middle"')}
      ${key(`${shape(body, "none")}${line("M340 132 Q400 170 460 132")}`)}`;
  },
  stickers: (a, b) => `<g transform="rotate(-8 300 260)"><circle cx="300" cy="260" r="110" fill="${a}"/>${text(300, 284, "CM", 72, "#fffaf0", 'text-anchor="middle"')}${key('<circle cx="300" cy="260" r="110" fill="none" stroke="#222220" stroke-width="6"/>')}</g>
    <g transform="rotate(10 520 300)"><path d="M520 170 l34 70 77 11 -56 54 13 77 -68 -36 -68 36 13 -77 -56 -54 77 -11z" fill="${b}"/>${key(line("M520 170 l34 70 77 11 -56 54 13 77 -68 -36 -68 36 13 -77 -56 -54 77 -11z"))}</g>
    <g transform="rotate(-4 400 450)"><rect x="300" y="400" width="220" height="90" rx="45" fill="#fffaf0"/>${text(410, 460, "404 SLEEP", 30, K, 'text-anchor="middle"')}<path d="M490 400 a45 45 0 0 1 30 45 h-30z" fill="url(#dots-b)"/>${key('<rect x="300" y="400" width="220" height="90" rx="45" fill="none" stroke="#222220" stroke-width="6"/>')}</g>`,
  tutoring: (a, b) => `${shape("M170 90 h460 v300 h-460z", a, "none")}<rect x="190" y="110" width="420" height="260" fill="#25423a"/>
    ${text(220, 190, "y = mx + c", 52, "#fffaf0")}${text(220, 260, "∫ x² dx = x³/3", 40, INK.mint)}${line("M230 300 q60 -50 120 0 t120 0", 5, b)}
    ${line("M260 390 L220 530 M540 390 L580 530", 10)}<path d="M600 330 L720 230" stroke="${b}" stroke-width="12" stroke-linecap="round"/>
    ${key(`${shape("M170 90 h460 v300 h-460z", "none")}<path d="M560 520 a40 40 0 1 1 80 0z" fill="${INK.black}"/>`)}`,
  printing: (a, b) => `<ellipse cx="400" cy="500" rx="240" ry="20" fill="url(#dots-b)"/>
    <g transform="rotate(-6 400 200)"><rect x="290" y="70" width="220" height="200" fill="#fffaf0"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="314" y="${100 + i * 28}" width="${170 - (i % 2) * 50}" height="10" fill="${i === 0 ? b : "#c9c3b4"}"/>`).join("")}${key('<rect x="290" y="70" width="220" height="200" fill="none" stroke="#222220" stroke-width="5"/>')}</g>
    ${shape("M200 240 h400 a20 20 0 0 1 20 20 v190 h-440 v-190 a20 20 0 0 1 20 -20z", a, "none")}<rect x="250" y="400" width="300" height="20" fill="${K}"/><circle cx="560" cy="290" r="12" fill="${b}"/>
    <rect x="260" y="420" width="280" height="70" fill="#fffaf0"/>${text(290, 466, "A4 × 100", 30, K)}
    ${key(`${shape("M200 240 h400 a20 20 0 0 1 20 20 v190 h-440 v-190 a20 20 0 0 1 20 -20z", "none")}<rect x="260" y="420" width="280" height="70" fill="none" stroke="${K}" stroke-width="5"/>`)}`,
  repairs: (a, b) => `<ellipse cx="400" cy="510" rx="240" ry="20" fill="url(#dots-b)"/>
    <g transform="rotate(-12 340 290)">${shape("M250 80 h180 a24 24 0 0 1 24 24 v370 a24 24 0 0 1 -24 24 h-180 a24 24 0 0 1 -24 -24 v-370 a24 24 0 0 1 24 -24z", a, "none")}<rect x="244" y="110" width="192" height="330" fill="#1f2a3a"/>
      ${line("M280 150 l60 80 l-30 40 l70 90 M340 230 l60 -40", 4, "#fffaf0")}${key(shape("M250 80 h180 a24 24 0 0 1 24 24 v370 a24 24 0 0 1 -24 24 h-180 a24 24 0 0 1 -24 -24 v-370 a24 24 0 0 1 24 -24z", "none"))}</g>
    <g transform="rotate(35 560 300)"><rect x="540" y="100" width="40" height="150" rx="14" fill="${b}"/><rect x="552" y="250" width="16" height="200" fill="#b9bec4"/>${key('<rect x="540" y="100" width="40" height="150" rx="14" fill="none" stroke="#222220" stroke-width="5"/><path d="M552 450 l8 24 l8 -24" fill="#222220"/>')}</g>`,
  notebooks: (a, b) => `<ellipse cx="410" cy="520" rx="220" ry="18" fill="url(#dots-b)"/>
    <g transform="rotate(4 400 300)">${shape("M250 80 h320 v420 h-320z", a, "none")}<rect x="290" y="110" width="250" height="360" fill="#fffaf0"/>
    <g stroke="${INK.blue}" stroke-width="1.5" opacity=".6">${Array.from({ length: 12 }, (_, i) => `<path d="M290 ${110 + i * 30} h250"/><path d="M${290 + i * 22} 110 v360"/>`).join("")}</g>
    ${line("M320 200 q40 -40 80 0 t80 0", 5, b)}${text(320, 300, "Notes", 40, K)}
    ${key(`${shape("M250 80 h320 v420 h-320z", "none")}${Array.from({ length: 11 }, (_, i) => `<circle cx="262" cy="${110 + i * 36}" r="12" fill="none" stroke="${K}" stroke-width="5"/>`).join("")}`)}</g>`,
  "art-supplies": (a, b) => `<ellipse cx="400" cy="520" rx="200" ry="20" fill="url(#dots-b)"/>
    ${[[-24, a], [-8, b], [8, INK.yellow], [22, INK.teal]].map(([rot, c], i) => `<g transform="rotate(${rot} 400 470)"><rect x="${382}" y="${110 - i * 6}" width="36" height="260" fill="${c}"/><path d="M382 ${110 - i * 6} l18 -50 l18 50z" fill="#f1d3a6"/><path d="M394 ${76 - i * 6} l6 -16 l6 16z" fill="${K}"/>${key(`<rect x="382" y="${110 - i * 6}" width="36" height="260" fill="none" stroke="${K}" stroke-width="4"/>`)}</g>`).join("")}
    ${shape("M300 330 h200 l-20 190 h-160z", "#fffaf0", "none")}<path d="M300 330 h200 l-6 60 h-188z" fill="url(#dots-a)"/>${key(shape("M300 330 h200 l-20 190 h-160z", "none"))}`,
  baked: (a) => `<ellipse cx="400" cy="480" rx="260" ry="26" fill="url(#dots-b)"/>
    ${[[300, 330, 1], [500, 300, .9], [410, 410, 1.05]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="110" fill="${a}"/><circle r="110" fill="url(#dots-b)" opacity=".5"/>${[[-40, -30], [30, -50], [50, 20], [-20, 40], [-60, 20], [10, 0]].map(([cx, cy]) => `<ellipse cx="${cx}" cy="${cy}" rx="13" ry="10" fill="${K}"/>`).join("")}${key('<circle r="110" fill="none" stroke="#222220" stroke-width="6"/>')}</g>`).join("")}`,
  snacks: (a, b) => `<ellipse cx="400" cy="500" rx="270" ry="22" fill="url(#dots-b)"/>
    ${shape("M180 470 L330 180 L480 470 Z", a, "none")}<path d="M180 470 L330 180 L360 240 L250 470Z" fill="url(#dots-b)" opacity=".6"/>${key(`${shape("M180 470 L330 180 L480 470 Z", "none")}${line("M210 440 q120 -30 240 0", 4)}`)}
    ${shape("M500 300 h170 l-18 190 h-134z", "#fffaf0", "none")}<rect x="506" y="320" width="158" height="40" fill="${b}"/>${line("M670 340 q50 0 44 50 q-6 40 -52 40", 10)}
    ${line("M550 280 q-14 -30 0 -60 M600 280 q-14 -30 0 -60", 5, "#9a948a")}${key(shape("M500 300 h170 l-18 190 h-134z", "none"))}`,
};

const BOOKS = ["mechanics", "electrical", "software", "calculus", "physics", "chemistry", "humanities"];
const LABEL = { mechanics: "Statics", electrical: "Circuits", software: "Algorithms", calculus: "Calculus", physics: "Physics", chemistry: "Chemistry", humanities: "Essays", hoodies: "BATCH 27", tees: "HACK" };
// Two-ink pairings that print well together.
const PAIRS = [[INK.blue, INK.pink], [INK.teal, INK.yellow], [INK.red, INK.federal], [INK.green, INK.orange], [INK.federal, INK.sun], [INK.burgundy, INK.mint], [INK.orange, INK.blue], [INK.pink, INK.teal]];
// Muted paper stocks only: the ink carries the colour, so red stays free for prices and buttons on the page.
const BG = ["#ebe5d8", "#e6e3da", "#ede4d9", "#e3e5de"];

export const LEAVES = [...BOOKS, ...Object.keys(objects)];

export function draw(leaf, variant) {
  const r = rng(leaf.length * 977 + variant * 131 + leaf.charCodeAt(0));
  const [a, b] = PAIRS[(leaf.length * 3 + variant * 5) % PAIRS.length];
  const bg = variant % 2 ? BG[(leaf.charCodeAt(1) + variant) % BG.length] : PAPER[variant % PAPER.length];
  const isBook = BOOKS.includes(leaf);
  const body = isBook ? (variant % 2 ? bookStack : book)(leaf, a, b, LABEL[leaf], r) : objects[leaf](a, b, r, LABEL[leaf] ?? "");
  const rot = ((r() - 0.5) * 8).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
  <defs>
    <pattern id="dots-a" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(15)"><circle cx="4.5" cy="4.5" r="2.2" fill="${a}"/></pattern>
    <pattern id="dots-b" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="2" fill="${K}" opacity=".55"/></pattern>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${variant + 3}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="rough"><feTurbulence baseFrequency=".035" numOctaves="2" seed="${variant}"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>
  </defs>
  <rect width="800" height="600" fill="${bg}"/>
  <g opacity=".5">${Array.from({ length: 18 }, (_, i) => `<circle cx="${(r() * 800) | 0}" cy="${(r() * 600) | 0}" r="${(2 + r() * 5) | 0}" fill="${i % 2 ? a : b}" opacity=".35"/>`).join("")}</g>
  <g filter="url(#rough)" transform="rotate(${rot} 400 300)">${body}</g>
  <rect width="800" height="600" filter="url(#grain)" opacity=".22"/>
</svg>`;
}
