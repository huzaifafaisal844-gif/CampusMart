"use server";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db, pool, reviews, wishlistItems } from "@/db";
import { getUser } from "@/lib/auth";
import { reserve } from "@/lib/reserve";
import { reserveSchema, reviewSchema, fieldErrors } from "@/lib/validation";
import { log } from "@/lib/log";
import type { FormState } from "./auth";

export async function reserveAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = reserveSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "That quantity isn't valid." };
  const { productId, quantity } = parsed.data;
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/products/${productId}`)}`);
  if (user.role !== "buyer") return { error: "Only buyer accounts can reserve items." };

  const result = await reserve(pool, user.id, productId, quantity);
  log("info", "reserve", { userId: user.id, productId, quantity, ok: result.ok });
  if (!result.ok) {
    return { error: result.reason === "sold_out" ? "Someone just reserved the last one. It's sold out for now." : "This item is no longer listed." };
  }
  redirect(`/account/orders/${result.orderId}?new=1`);
}

export async function toggleWishlist(productId: number): Promise<{ saved?: boolean; error?: string; login?: string }> {
  if (!Number.isInteger(productId) || productId <= 0) return { error: "Unknown product" };
  const user = await getUser();
  if (!user) return { login: `/login?next=${encodeURIComponent(`/products/${productId}`)}` };
  if (user.role !== "buyer") return { error: "Only buyer accounts have a wishlist." };
  const del = await db.delete(wishlistItems).where(and(eq(wishlistItems.userId, user.id), eq(wishlistItems.productId, productId))).returning();
  if (del.length) return { saved: false };
  await db.insert(wishlistItems).values({ userId: user.id, productId }).onConflictDoNothing();
  return { saved: true };
}

export async function postReview(_: FormState, form: FormData): Promise<FormState> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const { productId, rating, body } = parsed.data;
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/products/${productId}`)}`);

  // Only buyers with a completed order containing this product may review it.
  const bought = await db.execute(sql`
    select 1 from orders o join order_items oi on oi.order_id = o.id
    where o.buyer_id = ${user.id} and o.status = 'completed' and oi.product_id = ${productId} limit 1`);
  if (!bought.rowCount) return { error: "You can review this after a completed order for it." };

  const inserted = await db.insert(reviews).values({ productId, userId: user.id, rating, body }).onConflictDoNothing().returning();
  if (!inserted.length) return { error: "You've already reviewed this item." };
  updateTag(`reviews:${productId}`); // read-your-own-write: the review shows on the next render
  return { ok: "Thanks, your review is up." };
}
