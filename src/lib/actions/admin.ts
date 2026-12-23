"use server";
import { revalidatePath, updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, products, reviews, vendors } from "@/db";
import { getUser } from "@/lib/auth";

async function requireAdmin() {
  const user = await getUser();
  if (!user || user.role !== "admin") throw new Error("Forbidden");
}

const id = z.coerce.number().int().positive();

export async function setVendorStatus(vendorId: number, status: "approved" | "suspended") {
  await requireAdmin();
  const [v] = await db.update(vendors).set({ status: z.enum(["approved", "suspended"]).parse(status) })
    .where(eq(vendors.id, id.parse(vendorId))).returning();
  if (v) { updateTag("vendors"); updateTag("products"); updateTag(`vendor:${v.slug}`); }
  revalidatePath("/admin/vendors");
}

export async function unlistProduct(productId: number) {
  await requireAdmin();
  await db.update(products).set({ status: "draft" }).where(eq(products.id, id.parse(productId)));
  updateTag("products"); updateTag(`product:${productId}`);
  revalidatePath("/admin/reports");
}

export async function removeReview(reviewId: number) {
  await requireAdmin();
  const [r] = await db.delete(reviews).where(eq(reviews.id, id.parse(reviewId))).returning();
  if (r) updateTag(`reviews:${r.productId}`);
  revalidatePath("/admin/reports");
}
