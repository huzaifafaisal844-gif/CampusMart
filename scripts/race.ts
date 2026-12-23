/* Concurrency demo for the report and video: N buyers reserve the last unit at the same time.
   Usage: npm run race -- [productId] [buyers]   (defaults: first product, 50 buyers) */
import "dotenv/config";
import { Pool } from "pg";
import { reserve } from "../src/lib/reserve";

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 60 });
  const n = Number(process.argv[3] ?? 50);
  const id = Number(process.argv[2]) || (await pool.query(`select p.id from products p join vendors v on v.id = p.vendor_id where p.status='published' and v.status='approved' order by p.id limit 1`)).rows[0].id;
  await pool.query(`update products set stock = 1 where id = $1`, [id]);
  const buyers = (await pool.query(`select id from users where role = 'buyer' order by random() limit $1`, [n])).rows;
  console.log(`Product ${id}: stock set to 1. Firing ${buyers.length} reservations at once...`);
  const t = performance.now();
  const results = await Promise.all(buyers.map((b) => reserve(pool, b.id, id, 1)));
  const ok = results.filter((r) => r.ok);
  console.log({ succeeded: ok.length, soldOut: results.filter((r) => !r.ok).length, orderId: ok[0] && "orderId" in ok[0] ? ok[0].orderId : null,
    stockAfter: (await pool.query(`select stock from products where id = $1`, [id])).rows[0].stock, ms: Math.round(performance.now() - t) });
  await pool.end();
  process.exit(ok.length === 1 ? 0 : 1);
}
main();
