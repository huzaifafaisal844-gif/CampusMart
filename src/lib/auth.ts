import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db, sessions, users, vendors } from "@/db";

export const SESSION_COOKIE = "cm_session";
const MAX_AGE = 60 * 60 * 24 * 7;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export type Role = "buyer" | "vendor" | "admin";
export type SessionUser = { id: number; email: string; name: string; role: Role };

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({ id: sha(token), userId, expiresAt: new Date(Date.now() + MAX_AGE * 1000) });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha(token)));
  jar.delete(SESSION_COOKIE);
}

// Cached per request: layouts, pages and actions can all call it for one DB hit.
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ id: users.id, email: users.email, name: users.name, role: users.role })
    .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha(token)), gt(sessions.expiresAt, new Date())));
  return row ?? null;
});

/** Server-side guard for pages: redirect to login if signed out, 404 if the role is wrong
 *  (a 404 doesn't reveal that the area exists). */
export async function requireRole(roles: Role[], next: string): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!roles.includes(user.role)) notFound();
  return user;
}

/** The approved vendor a vendor user owns; suspended or pending vendors get a clear state, not data. */
export const getOwnVendor = cache(async (userId: number) => {
  const [v] = await db.select().from(vendors).where(eq(vendors.ownerId, userId));
  return v ?? null;
});
