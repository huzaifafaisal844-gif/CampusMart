import { NextResponse, type NextRequest } from "next/server";
import { catalogueSchema } from "@/lib/validation";
import { searchProducts } from "@/lib/queries";
import { jsonError } from "@/lib/http";
import { timed } from "@/lib/log";
import { decodeCursor } from "@/lib/cursor";

// GET /api/products?q=&category=&cursor=  Cursor-paginated JSON search for the search suggestions.
export async function GET(req: NextRequest) {
  const raw = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = catalogueSchema.strict().safeParse(raw);
  if (!parsed.success) return jsonError(400, "Invalid query", parsed.error.issues.map((i) => i.path.join(".")));
  if (raw.cursor !== undefined && !decodeCursor(parsed.data.cursor)) return jsonError(400, "Invalid cursor");
  const result = await timed("api.products", () => searchProducts(parsed.data), { q: parsed.data.q });
  return NextResponse.json({
    items: result.items.map(({ id, title, priceCents, vendorName, categoryPath }) => ({ id, title, priceCents, vendorName, categoryPath })),
    nextCursor: result.nextCursor,
  });
}
