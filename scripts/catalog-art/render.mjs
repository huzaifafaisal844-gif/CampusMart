// Rasterises every category variant to public/catalog/<leaf>-<n>.jpg (needs Playwright's Chromium).
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { draw, LEAVES } from "./draw.mjs";

export const VARIANTS = 4;
const out = new URL("../../public/catalog/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1.5 });
for (const leaf of LEAVES) for (let v = 0; v < VARIANTS; v++) {
  await page.setContent(`<html><body style="margin:0">${draw(leaf, v)}</body></html>`);
  await page.locator("svg").screenshot({ path: `${out}${leaf}-${v}.jpg`, type: "jpeg", quality: 82 });
}
await browser.close();
console.log(`wrote ${LEAVES.length * VARIANTS} images to public/catalog/`);
