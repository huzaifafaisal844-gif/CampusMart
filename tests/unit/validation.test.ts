import { describe, expect, it } from "vitest";
import { catalogueSchema, productSchema, registerSchema, reviewSchema, validateImages } from "@/lib/validation";

describe("validation", () => {
  it("rejects short passwords and bad emails on register", () => {
    const r = registerSchema.safeParse({ name: "Ali", email: "nope", password: "short" });
    expect(r.success).toBe(false);
    expect(Object.keys(r.error!.flatten().fieldErrors).sort()).toEqual(["email", "password"]);
  });
  it("normalises email case", () =>
    expect(registerSchema.parse({ name: "Ali Khan", email: " Ali@Uni.EDU ", password: "password123" }).email).toBe("ali@uni.edu"));
  it("never lets a client pick the admin role", () =>
    expect(registerSchema.safeParse({ name: "Ali Khan", email: "a@b.co", password: "password123", role: "admin" }).success).toBe(false));
  it("coerces product price and rejects negative stock", () => {
    expect(productSchema.parse({ title: "Casio", price: "1500", stock: "2", categoryId: "3", status: "published" }).price).toBe(1500);
    expect(productSchema.safeParse({ title: "Casio", price: "1", stock: "-1", categoryId: "3", status: "draft" }).success).toBe(false);
  });
  it("drops junk catalogue params instead of failing", () => {
    const p = catalogueSchema.parse({ sort: "drop table", min: "abc", category: "../etc" });
    expect(p).toMatchObject({ sort: "new", min: undefined, category: undefined });
  });
  it("limits ratings to 1-5", () => expect(reviewSchema.safeParse({ productId: 1, rating: 6, body: "great item" }).success).toBe(false));
  it("validates image type, size and count", () => {
    const f = (type: string, size: number) => new File([new Uint8Array(size)], "x", { type });
    expect(validateImages([f("image/png", 10)])).toBeNull();
    expect(validateImages([f("image/gif", 10)])).toMatch(/JPG, PNG or WebP/);
    expect(validateImages([f("image/png", 3 * 1024 * 1024)])).toMatch(/under 2 MB/);
    expect(validateImages(Array.from({ length: 6 }, () => f("image/png", 1)))).toMatch(/at most 5/);
    expect(validateImages(Array.from({ length: 3 }, () => f("image/png", 1.5 * 1024 * 1024)))).toMatch(/total under 4 MB/);
  });
});
