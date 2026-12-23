/* N+1 demo for the catalogue cards: vendor name + average rating per product.
   "Before" loads 24 products, then 2 queries per card. "After" is the single CARD_SELECT shape used in src/lib/queries.ts. */
import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let count = 0;
const q = (text: string, params?: unknown[]) => { count++; return pool.query(text, params); };

async function before() {
  const { rows } = await q(`select id, title, price_cents, vendor_id from products where status = 'published' order by created_at desc, id desc limit 24`);
  for (const p of rows) {
    p.vendor = (await q(`select name from vendors where id = $1`, [p.vendor_id])).rows[0].name;
    p.rating = (await q(`select avg(rating) from reviews where product_id = $1`, [p.id])).rows[0].avg;
  }
  return rows;
}

async function after() {
  const { rows } = await q(`
    select p.id, p.title, p.price_cents, v.name as vendor, r.avg as rating
    from products p join vendors v on v.id = p.vendor_id
    left join lateral (select avg(rating) as avg from reviews where product_id = p.id) r on true
    where p.status = 'published' order by p.created_at desc, p.id desc limit 24`);
  return rows;
}

async function measure(name: string, fn: () => Promise<unknown[]>) {
  await fn(); // warm up
  count = 0;
  const t = performance.now();
  const rows = await fn();
  return { name, queries: count, rows: rows.length, ms: Math.round((performance.now() - t) * 10) / 10 };
}

(async () => {
  console.table([await measure("before (N+1)", before), await measure("after (one query)", after)]);
  await pool.end();
})();
