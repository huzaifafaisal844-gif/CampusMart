import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { jsonError } from "@/lib/http";
import { log } from "@/lib/log";

const body = z.union([
  z.object({ tag: z.string().regex(/^[a-z]+(:[\w-]+)?$/).max(100) }),
  z.object({ path: z.string().startsWith("/").max(200) }),
]);

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// POST /api/revalidate  header x-revalidate-secret, body {"tag":"products"} or {"path":"/products/12"}
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const given = req.headers.get("x-revalidate-secret");
  if (!secret) return jsonError(503, "Revalidation is not configured");
  if (!given) return jsonError(401, "Missing x-revalidate-secret header");
  if (!same(given, secret)) return jsonError(403, "Wrong secret");
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, 'Send {"tag": "..."} or {"path": "/..."}');
  if ("tag" in parsed.data) revalidateTag(parsed.data.tag, { expire: 0 });
  else revalidatePath(parsed.data.path);
  log("info", "revalidate", parsed.data);
  return NextResponse.json({ revalidated: true, ...parsed.data, now: Date.now() });
}
