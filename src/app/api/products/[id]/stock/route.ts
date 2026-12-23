import { NextResponse } from "next/server";
import { getStock } from "@/lib/queries";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic"; // live value, never cached

export async function GET(_: Request, ctx: RouteContext<"/api/products/[id]/stock">) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return jsonError(400, "Product id must be a positive integer");
  const stock = await getStock(id);
  if (stock === null) return jsonError(404, "Product not found");
  return NextResponse.json({ id, stock }, { headers: { "Cache-Control": "no-store" } });
}
