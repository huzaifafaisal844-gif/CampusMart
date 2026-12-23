-- Vendor photos stored in the database (served by /api/uploads/[name]); deleting a product deletes its files.
CREATE TABLE IF NOT EXISTS "upload_files" (
	"name" text PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
	"type" text NOT NULL,
	"data" bytea NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
