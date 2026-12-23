// Needs a seeded database (DATABASE_URL). Fires concurrent reservations at the last unit.
import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { reserve } from "@/lib/reserve";

const url = process.env.DATABASE_URL;
const pool = url ? new Pool({ connectionString: url, max: 20 }) : null;
afterAll(() => pool?.end());

describe.skipIf(!url)("reservation concurrency", () => {
  it("lets exactly one of 20 simultaneous buyers take the last unit", async () => {
    const { rows: [p] } = await pool!.query(`select p.id from products p join vendors v on v.id = p.vendor_id
      where p.status = 'published' and v.status = 'approved' order by p.id limit 1`);
    await pool!.query(`update products set stock = 1 where id = $1`, [p.id]);
    const { rows: buyers } = await pool!.query(`select id from users where role = 'buyer' order by id limit 20`);
    const results = await Promise.all(buyers.map((b) => reserve(pool!, b.id, p.id, 1)));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok && r.reason === "sold_out")).toHaveLength(19);
    const { rows: [after] } = await pool!.query(`select stock from products where id = $1`, [p.id]);
    expect(after.stock).toBe(0);
  });
});
