import { sql } from "drizzle-orm";
import {
  pgTable, pgEnum, serial, integer, text, timestamp, uniqueIndex, index, primaryKey, check, smallint, customType,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["buyer", "vendor", "admin"]);
export const vendorStatusEnum = pgEnum("vendor_status", ["pending", "approved", "suspended"]);
export const productStatusEnum = pgEnum("product_status", ["draft", "published"]);
export const orderStatusEnum = pgEnum("order_status", ["reserved", "confirmed", "completed", "cancelled"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: roleEnum("role").notNull().default("buyer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Extension to the suggested model: server-side sessions so logout and suspension take effect at once.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256 of the cookie token; the raw token is never stored
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => users.id),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  status: vendorStatusEnum("status").notNull().default("pending"),
}, (t) => [index("vendors_owner_idx").on(t.ownerId)]);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  parentId: integer("parent_id"),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  path: text("path").notNull().unique(), // e.g. books/engineering
}, (t) => [index("categories_parent_idx").on(t.parentId)]);

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id").notNull().references(() => vendors.id),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  stock: integer("stock").notNull().default(0),
  status: productStatusEnum("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("products_stock_nonneg", sql`${t.stock} >= 0`),
  check("products_price_nonneg", sql`${t.priceCents} >= 0`),
  index("products_vendor_idx").on(t.vendorId),
  index("products_category_idx").on(t.categoryId),
]);

export const productImages = pgTable("product_images", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: smallint("position").notNull().default(0),
}, (t) => [index("product_images_product_idx").on(t.productId, t.position)]);

// Vendor photo bytes live in Postgres, so uploads work the same locally and on serverless hosts (no writable disk).
// shortcut: images share the database's storage quota (Neon free: 0.5 GB); move to object storage (S3/R2/Vercel Blob) past a few thousand photos.
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
export const uploadFiles = pgTable("upload_files", {
  name: text("name").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  buyerId: integer("buyer_id").notNull().references(() => users.id),
  status: orderStatusEnum("status").notNull().default("reserved"),
  totalCents: integer("total_cents").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("orders_buyer_idx").on(t.buyerId)]);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => products.id),
  quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
}, (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_product_idx").on(t.productId)]);

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id),
  rating: smallint("rating").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("reviews_product_user_uq").on(t.productId, t.userId),
  check("reviews_rating_range", sql`${t.rating} between 1 and 5`),
]);

export const wishlistItems = pgTable("wishlist_items", {
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.userId, t.productId] })]);
