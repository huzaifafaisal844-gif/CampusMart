import { eq } from "drizzle-orm";
import { db, uploadFiles } from "@/db";
import { jsonError } from "@/lib/http";

// Serves vendor photos from the upload_files table. Names are UUIDs we generated, so anything else is rejected
// before touching the database. The bytes never change for a name, so browsers and next/image cache them for good.
export async function GET(_: Request, ctx: RouteContext<"/api/uploads/[name]">) {
  const { name } = await ctx.params;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(name)) return jsonError(404, "Not found");
  const [file] = await db.select({ type: uploadFiles.type, data: uploadFiles.data }).from(uploadFiles).where(eq(uploadFiles.name, name));
  if (!file) return jsonError(404, "Not found");
  return new Response(new Uint8Array(file.data), { headers: { "Content-Type": file.type, "Cache-Control": "public, max-age=31536000, immutable" } });
}
