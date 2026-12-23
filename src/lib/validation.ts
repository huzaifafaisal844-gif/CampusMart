import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Enter a valid email address");
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password"), next: z.string().optional() });
export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email,
  password: z.string().min(8, "Use at least 8 characters").max(128),
  role: z.enum(["buyer", "vendor"]).default("buyer"),
  next: z.string().optional(),
});

export const SORTS = ["new", "price-asc", "price-desc"] as const;
export const catalogueSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  category: z.string().regex(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/).optional().catch(undefined),
  min: z.coerce.number().int().min(0).optional().catch(undefined),
  max: z.coerce.number().int().min(0).optional().catch(undefined),
  sort: z.enum(SORTS).default("new").catch("new"),
  cursor: z.string().max(200).optional().catch(undefined),
});

export const productSchema = z.object({
  title: z.string().trim().min(3, "Title is too short").max(120),
  description: z.string().trim().max(2000).default(""),
  price: z.coerce.number({ message: "Enter a price" }).min(0, "Price can't be negative").max(1_000_000, "That price is too high"),
  stock: z.coerce.number().int("Stock must be a whole number").min(0).max(10_000),
  categoryId: z.coerce.number().int().positive("Choose a category"),
  status: z.enum(["draft", "published"]),
});

export const reviewSchema = z.object({
  productId: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1, "Pick 1 to 5 stars").max(5),
  body: z.string().trim().min(5, "Write a few words").max(1000),
});

export const reserveSchema = z.object({ productId: z.coerce.number().int().positive(), quantity: z.coerce.number().int().min(1).max(5).default(1) });
export const orderStatusSchema = z.object({ orderId: z.coerce.number().int().positive(), status: z.enum(["confirmed", "completed", "cancelled"]) });

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
// One form post carries all photos; Vercel rejects request bodies over 4.5 MB.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export function validateImages(files: File[]): string | null {
  const real = files.filter((f) => f.size > 0);
  if (real.length > 5) return "Upload at most 5 images";
  for (const f of real) {
    if (!(IMAGE_TYPES as readonly string[]).includes(f.type)) return `${f.name}: use JPG, PNG or WebP`;
    if (f.size > MAX_IMAGE_BYTES) return `${f.name}: images must be under 2 MB`;
  }
  if (real.reduce((n, f) => n + f.size, 0) > MAX_UPLOAD_BYTES) return "Photos added at once must total under 4 MB";
  return null;
}

export const fieldErrors = (e: z.ZodError) => z.flattenError(e).fieldErrors as Record<string, string[] | undefined>;
