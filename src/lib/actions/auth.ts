"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, users, vendors } from "@/db";
import { createSession, destroySession } from "@/lib/auth";
import { loginSchema, registerSchema, fieldErrors } from "@/lib/validation";
import { safeNext } from "@/lib/safe-next";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { log } from "@/lib/log";

export type FormState = { error?: string; fields?: Record<string, string[] | undefined>; ok?: string } | undefined;

// Hash of a random password; compared when the email is unknown so both paths take the same time.
const DUMMY_HASH = "$2b$10$5QMIPzT80C8L/X7VH5yTPeuxjU9.FwmoPYAU4aRgu4Y3mzdxOgr.m";

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const { email, password, next } = parsed.data;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `login:${ip}:${email}`;
  const limit = rateLimit(key);
  if (!limit.ok) return { error: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.` };

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    log("warn", "login_failed", { email });
    return { error: "That email and password don't match." };
  }
  resetRateLimit(key);
  await createSession(user.id);
  const fallback = user.role === "admin" ? "/admin" : user.role === "vendor" ? "/vendor/dashboard" : "/account";
  redirect(safeNext(next, fallback)); // throws, so it stays outside any try/catch
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fields: fieldErrors(parsed.error) };
  const { name, email, password, role, next } = parsed.data;

  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (exists) return { fields: { email: ["An account with this email already exists. Log in instead."] } };

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(users).values({ name, email, passwordHash, role }).returning({ id: users.id });
  if (role === "vendor") {
    // New shops start as "pending" until an admin approves them.
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "shop";
    await db.insert(vendors).values({ ownerId: user.id, slug: `${base}-${user.id}`, name: `${name}'s shop`, status: "pending" });
  }
  await createSession(user.id);
  redirect(safeNext(next, role === "vendor" ? "/vendor/dashboard" : "/account"));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
