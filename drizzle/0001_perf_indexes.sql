-- Indexes added after measuring with EXPLAIN ANALYZE on 100k products (docs/performance.md).
-- Q1: catalogue "newest first". Partial: only published rows are ever listed, so drafts don't bloat it.
--     Matches ORDER BY created_at DESC, id DESC so Postgres walks the index and stops after LIMIT.
CREATE INDEX IF NOT EXISTS "products_published_new_idx" ON "products" ("created_at" DESC, "id" DESC) WHERE "status" = 'published';--> statement-breakpoint
-- Q4/Q5: price sorts. Same idea; also what makes keyset pagination "(price_cents, id) > (...)" an index range scan.
CREATE INDEX IF NOT EXISTS "products_published_price_idx" ON "products" ("price_cents", "id") WHERE "status" = 'published';--> statement-breakpoint
-- Q2: title ILIKE '%term%' can't use a b-tree (leading wildcard). A trigram GIN index can.
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "products_title_trgm_idx" ON "products" USING gin ("title" gin_trgm_ops);
