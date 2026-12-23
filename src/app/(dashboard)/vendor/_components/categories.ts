import "server-only";
import { db, categories } from "@/db";
import { asc } from "drizzle-orm";
export const leafAndAll = () => db.select({ id: categories.id, path: categories.path, name: categories.name }).from(categories).orderBy(asc(categories.path));
