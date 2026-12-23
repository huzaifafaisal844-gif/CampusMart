// Keyset cursor for the catalogue: (sort value, id) encoded as base64url JSON.
export type Cursor = { v: number | string; id: number };
export const encodeCursor = (c: Cursor) => Buffer.from(JSON.stringify(c)).toString("base64url");
export function decodeCursor(s: string | undefined | null): Cursor | null {
  if (!s) return null;
  try {
    const c = JSON.parse(Buffer.from(s, "base64url").toString());
    return Number.isInteger(c?.id) && (typeof c.v === "number" || typeof c.v === "string") ? c : null;
  } catch {
    return null;
  }
}
