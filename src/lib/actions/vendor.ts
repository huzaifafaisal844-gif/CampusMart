"use server";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, pool, products, productImages, uploadFiles, vendors } from "@/db";
import { getUser, getOwnVendor } from "@/lib/auth";
import { productSchema, orderStatusSchema, validateImages, fieldErrors } from "@/lib/validation";
import { toCents } from "@/lib/money";
import type { FormState } from "./auth";

async function requireApprovedVendor() {
  const user = await getUser();
  if (!user) redirect("/login?next=/vendor/products");
  if (user.role !== "vendor") throw new Error("Forbidden");
  const vendor = await getOwnVendor(user.id);
  if (!vendor || vendor.status !== "approved") throw new Error("Your shop isn't approved yet");
  return vendor;
}

/** Ownership check: the product must belong to the signed-in vendor. */
async function ownProduct(vendorId: number, id: number) {
  const [p] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, id), eq(products.vendorId, vendorId)));
  return p ?? null;
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
async function saveImages(productId: number, files: File[], startAt: number) {
  let pos = startAt;
  for (const f of files.filter((f) => f.size > 0)) {
    const name = `${randomUUID()}.${EXT[f.type]}`; // never trust the client's filename
    await db.insert(uploadFiles).values({ name, productId, type: f.type, data: Buffer.from(await f.arrayBuffer()) });
    await db.insert(productImages).values({ productId, url: `/api/uploads/${name}`, position: pos++ });
  }
}

function invalidate(id: number, mode: "swr" | "now", vendorSlug: string) {
  if (mode === "now") {
    // "Publish now": expire immediately so the very next request renders fresh data.
    updateTag("products"); updateTag(`product:${id}`); updateTag(`vendor:${vendorSlug}`);
    revalidatePath(`/products/${id}`);
  } else {
    // Normal save: mark stale; visitors get the cached page once while it regenerates in the background.
    revalidateTag("products", "max"); revalidateTag(`product:${id}`, "max"); revalidateTag(`vendor:${vendorSlug}`, "max");
  }
}

export async function saveProduct(_: FormState, form: FormData): Promise<FormState> {
  let vendor;
  try { vendor = await requireApprovedVendor(); } catch (e) { return { error: (e as Error).message }; }
  const parsed = productSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const files = form.getAll("images").filter((f): f is File => f instanceof File);
  const imgError = validateImages(files);
  if (imgError) return { fields: { images: [imgError] } };

  const { price, ...data } = parsed.data;
  const values = { ...data, priceCents: toCents(price), updatedAt: new Date() };
  const id = Number(form.get("id")) || null;
  let productId: number;
  let count = 0;
  if (id) {
    if (!(await ownProduct(vendor.id, id))) return { error: "That product isn't yours." };
    // Check the photo limit before writing anything, so a refused save changes nothing.
    count = ((await db.execute(sql`select count(*)::int as count from product_images where product_id = ${id}`)).rows[0] as { count: number }).count;
    if (count + files.filter((f) => f.size > 0).length > 5) return { fields: { images: ["A product can have at most 5 images"] } };
    await db.update(products).set(values).where(eq(products.id, id));
    productId = id;
  } else {
    const [row] = await db.insert(products).values({ ...values, vendorId: vendor.id }).returning({ id: products.id });
    productId = row.id;
  }
  await saveImages(productId, files, count);

  invalidate(productId, form.get("intent") === "publish-now" ? "now" : "swr", vendor.slug);
  redirect(`/vendor/products?saved=${productId}`);
}

export async function publishNow(productId: number) {
  const vendor = await requireApprovedVendor();
  if (!(await ownProduct(vendor.id, productId))) throw new Error("That product isn't yours.");
  await db.update(products).set({ status: "published", updatedAt: new Date() }).where(eq(products.id, productId));
  invalidate(productId, "now", vendor.slug);
}

export async function deleteProduct(productId: number) {
  const vendor = await requireApprovedVendor();
  if (!(await ownProduct(vendor.id, productId))) throw new Error("That product isn't yours.");
  // Products that were ordered are kept for order history and unlisted instead of deleted.
  const used = await db.execute(sql`select 1 from order_items where product_id = ${productId} limit 1`);
  if (used.rowCount) await db.update(products).set({ status: "draft", updatedAt: new Date() }).where(eq(products.id, productId));
  else await db.delete(products).where(eq(products.id, productId));
  invalidate(productId, "now", vendor.slug);
  revalidatePath("/vendor/products");
}

export async function updateOrderStatus(_: FormState, form: FormData): Promise<FormState> {
  let vendor;
  try { vendor = await requireApprovedVendor(); } catch (e) { return { error: (e as Error).message }; }
  const parsed = orderStatusSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Pick a valid status." };
  const { orderId, status } = parsed.data;

  const client = await pool.connect();
  try {
    await client.query("begin");
    const own = await client.query(
      `select o.status from orders o where o.id = $1 and exists
         (select 1 from order_items oi join products p on p.id = oi.product_id where oi.order_id = o.id and p.vendor_id = $2)
       for update`, [orderId, vendor.id]);
    if (!own.rowCount) { await client.query("rollback"); return { error: "Order not found." }; }
    const from = own.rows[0].status as string;
    const allowed: Record<string, string[]> = { reserved: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled"] };
    if (!allowed[from]?.includes(status)) { await client.query("rollback"); return { error: `A ${from} order can't become ${status}.` }; }
    await client.query(`update orders set status = $2 where id = $1`, [orderId, status]);
    if (status === "cancelled") {
      // Give the reserved units back.
      await client.query(`update products p set stock = p.stock + oi.quantity from order_items oi where oi.order_id = $1 and oi.product_id = p.id`, [orderId]);
    }
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
  revalidatePath("/vendor/orders");
  return { ok: `Order #${orderId} is now ${status}.` };
}

export async function updateVendorProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user || user.role !== "vendor") return { error: "Forbidden" };
  const name = String(form.get("name") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  if (name.length < 2 || name.length > 80) return { fields: { name: ["Use 2 to 80 characters"] } };
  if (description.length > 600) return { fields: { description: ["Keep it under 600 characters"] } };
  const [v] = await db.update(vendors).set({ name, description }).where(eq(vendors.ownerId, user.id)).returning();
  if (v) { revalidateTag(`vendor:${v.slug}`, "max"); revalidateTag("vendors", "max"); }
  return { ok: "Shop profile saved." };
}
