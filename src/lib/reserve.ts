import type { Pool } from "pg";

export type ReserveResult =
  | { ok: true; orderId: number }
  | { ok: false; reason: "sold_out" | "not_found" };

/** Atomic reservation. The conditional UPDATE locks the row; a second concurrent request waits,
 *  then re-checks "stock >= qty" against the committed value and updates 0 rows. No read-then-write race. */
export async function reserve(pool: Pool, buyerId: number, productId: number, quantity = 1): Promise<ReserveResult> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const upd = await client.query<{ price_cents: number }>(
      `update products p set stock = stock - $2, updated_at = now()
         from vendors v
        where p.id = $1 and v.id = p.vendor_id and v.status = 'approved' and p.status = 'published' and p.stock >= $2
       returning p.price_cents`,
      [productId, quantity],
    );
    if (upd.rowCount !== 1) {
      await client.query("rollback");
      const exists = await pool.query(`select 1 from products where id = $1 and status = 'published'`, [productId]);
      return { ok: false, reason: exists.rowCount ? "sold_out" : "not_found" };
    }
    const price = upd.rows[0].price_cents; // price comes from the database, never from the client
    const order = await client.query<{ id: number }>(
      `insert into orders (buyer_id, status, total_cents) values ($1, 'reserved', $2) returning id`,
      [buyerId, price * quantity],
    );
    await client.query(`insert into order_items (order_id, product_id, quantity, unit_price_cents) values ($1, $2, $3, $4)`,
      [order.rows[0].id, productId, quantity, price]);
    await client.query("commit");
    return { ok: true, orderId: order.rows[0].id };
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}
