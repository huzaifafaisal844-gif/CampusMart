/* Runs EXPLAIN (ANALYZE, BUFFERS) for the hot queries and prints timings + plan heads.
   Usage: npm run explain -- <label>   (writes docs/explain-<label>.md) */
import "dotenv/config";
import { writeFileSync, mkdirSync } from "node:fs";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const VISIBLE = `p.status = 'published' and v.status = 'approved'`;

const QUERIES: Record<string, { sql: string; params?: unknown[] }> = {
  "Q1 catalogue, newest first (page 1)": { sql: `
    select p.id, p.title, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where ${VISIBLE} order by p.created_at desc, p.id desc limit 25` },
  "Q2 title search ILIKE '%calculus%'": { sql: `
    select p.id, p.title from products p join vendors v on v.id = p.vendor_id
    where ${VISIBLE} and p.title ilike $1 order by p.created_at desc, p.id desc limit 25`, params: ["%calculus%"] },
  "Q2b rare-term search ILIKE '%tanenbaum%'": { sql: `
    select p.id, p.title from products p join vendors v on v.id = p.vendor_id
    where ${VISIBLE} and p.title ilike $1 order by p.created_at desc, p.id desc limit 25`, params: ["%tanenbaum%"] },
  "Q3 buyer order history (FK index already present, for contrast)": { sql: `
    select o.id, o.status, o.total_cents from orders o where o.buyer_id = $1 order by o.created_at desc, o.id desc limit 100`, params: [300] },
  "Q4 catalogue by price, deep page via OFFSET 20000": { sql: `
    select p.id, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where ${VISIBLE} order by p.price_cents asc, p.id asc offset 20000 limit 25` },
  "Q5 catalogue by price, same deep page via keyset": { sql: `
    select p.id, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where ${VISIBLE} and (p.price_cents, p.id) > ($1, $2) order by p.price_cents asc, p.id asc limit 25`, params: [] },
};

async function main() {
  const label = process.argv[2] ?? "run";
  // Find the keyset cursor that matches OFFSET 20000 so Q4 and Q5 return the same rows.
  const c = await pool.query(`select p.price_cents, p.id from products p join vendors v on v.id = p.vendor_id where ${VISIBLE} order by p.price_cents, p.id offset 19999 limit 1`);
  QUERIES["Q5 catalogue by price, same deep page via keyset"].params = [c.rows[0].price_cents, c.rows[0].id];
  await pool.query("analyze");
  let md = `# EXPLAIN ANALYZE: ${label}\n\nRows: ${(await pool.query("select (select count(*) from products) p, (select count(*) from orders) o")).rows.map((r) => `${r.p} products, ${r.o} orders`)[0]}\n\n`;
  md += "| Query | Median exec time (5 runs) | Top plan nodes |\n|---|---|---|\n";
  const plans: string[] = [];
  for (const [name, q] of Object.entries(QUERIES)) {
    const times: number[] = [];
    let plan = "";
    for (let i = 0; i < 5; i++) {
      const r = await pool.query(`explain (analyze, buffers) ${q.sql}`, q.params);
      const lines = r.rows.map((x) => x["QUERY PLAN"] as string);
      times.push(Number(/Execution Time: ([\d.]+)/.exec(lines.at(-1)!)![1]));
      plan = lines.join("\n");
    }
    times.sort((a, b) => a - b);
    const nodes = [...plan.matchAll(/(?:->\s+)?(Seq Scan|Index Scan(?: Backward)?|Index Only Scan|Bitmap Heap Scan|Bitmap Index Scan|Sort|Incremental Sort|Hash Join|Nested Loop|Limit)(?: using (\w+))? on (\w+)/g)].slice(0, 3).map((m) => `${m[1]}${m[2] ? ` using ${m[2]}` : ""} on ${m[3]}`);
    md += `| ${name} | ${times[2].toFixed(2)} ms | ${nodes.join("; ") || plan.split("\n")[0].trim()} |\n`;
    plans.push(`## ${name}\n\n\`\`\`sql${q.sql}\n\`\`\`\n\n\`\`\`\n${plan}\n\`\`\`\n`);
  }
  md += "\n" + plans.join("\n");
  mkdirSync("docs", { recursive: true });
  writeFileSync(`docs/explain-${label}.md`, md);
  console.log(md.split("\n## ")[0]);
  await pool.end();
}
main();
