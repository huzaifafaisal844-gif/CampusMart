import { catalogueSchema } from "@/lib/validation";

// /products?q=...&sort=... is rewritten by proxy.ts to /catalogue/<key>, so each distinct search is an ISR page.
// The key is the validated, canonical query (fixed order, defaults and junk dropped) as base64url,
// so ?sort=new&x=1 and no query at all share one cached page.
export type CatalogueParams = ReturnType<typeof catalogueSchema.parse>;
const ORDER = ["q", "category", "min", "max", "sort", "cursor"] as const;

export function parseCatalogue(raw: Record<string, string | undefined>): CatalogueParams {
  return catalogueSchema.parse(Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== undefined && v !== "")));
}

export function catalogueKey(search: URLSearchParams): string {
  const p = parseCatalogue(Object.fromEntries(search));
  const s = new URLSearchParams();
  for (const k of ORDER) if (p[k] !== undefined && !(k === "sort" && p.sort === "new")) s.set(k, String(p[k]));
  return s.size ? Buffer.from(s.toString()).toString("base64url") : "all";
}

export function paramsFromKey(key: string): CatalogueParams {
  const s = key === "all" ? "" : Buffer.from(key, "base64url").toString();
  return parseCatalogue(Object.fromEntries(new URLSearchParams(s)));
}
