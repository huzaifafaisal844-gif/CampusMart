// JS weight per page: sums the gzip size of every chunk a page loads before scrolling, on desktop and phone.
// Run against a production server (npm run build && npm start): node scripts/js-weight.mjs
import { chromium } from "playwright";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3000";
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  for (const path of ["/", "/products", "/products/24"]) {
    const p = await b.newPage({ viewport });
    const urls = new Set();
    p.on("response", (r) => { const u = new URL(r.url()); if (u.pathname.startsWith("/_next/static/chunks/") && u.pathname.endsWith(".js")) urls.add(u.pathname); });
    await p.goto(BASE + path, { waitUntil: "networkidle" });
    let gz = 0, biggest = ["", 0];
    for (const u of urls) {
      const g = gzipSync(readFileSync(new URL(`../.next${u.replace("/_next", "")}`, import.meta.url))).length;
      gz += g; if (g > biggest[1]) biggest = [u.split("/").pop(), g];
    }
    console.log(`${path} ${name}: ${urls.size} chunks, ${(gz / 1024).toFixed(0)} KB gzip, largest ${biggest[0]} ${(biggest[1] / 1024).toFixed(0)} KB`);
    await p.close();
  }
}
await b.close();
