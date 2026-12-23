import { NextResponse } from "next/server";
// One JSON error shape for every Route Handler: { error: { code, message, details? } }
export function jsonError(status: 400 | 401 | 403 | 404 | 409 | 429 | 500 | 503, message: string, details?: unknown) {
  const code = { 400: "bad_request", 401: "unauthorized", 403: "forbidden", 404: "not_found", 409: "conflict", 429: "rate_limited", 500: "internal", 503: "unavailable" }[status];
  return NextResponse.json({ error: { code, message, ...(details ? { details } : {}) } }, { status });
}
