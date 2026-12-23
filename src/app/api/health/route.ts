import { NextResponse } from "next/server";
import { pool } from "@/db";
import { log } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET() {
  const start = performance.now();
  try {
    await pool.query("select 1");
    const dbMs = Math.round(performance.now() - start);
    return NextResponse.json({ status: "ok", db: { ok: true, latencyMs: dbMs }, pool: { total: pool.totalCount, idle: pool.idleCount, waiting: pool.waitingCount } });
  } catch (e) {
    log("error", "health_db_failed", { error: (e as Error).message });
    return NextResponse.json({ status: "degraded", db: { ok: false } }, { status: 503 });
  }
}
