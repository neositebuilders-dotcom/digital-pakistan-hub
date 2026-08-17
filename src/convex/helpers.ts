import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { type MutationCtx, type QueryCtx } from "./_generated/server";

export type Ctx = QueryCtx | MutationCtx;

/** Returns the signed-in user or throws. */
export async function requireUser(ctx: Ctx): Promise<Doc<"users">> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new ConvexError({ message: "Please sign in to continue." });
  }
  const user = await ctx.db.get(userId);
  if (!user) {
    throw new ConvexError({ message: "Account not found." });
  }
  return user;
}

/** Returns the signed-in admin or throws. */
export async function requireAdmin(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") {
    throw new ConvexError({ message: "Admin access required." });
  }
  return user;
}

export const settingsKeyValidator = v.union(
  v.literal("general"),
  v.literal("payments"),
  v.literal("email"),
  v.literal("store"),
  v.literal("counters"),
);

export type SettingsKey = "general" | "payments" | "email" | "store" | "counters";

/** Read a settings document (never throws; returns null when missing). */
export async function getSetting(
  ctx: Ctx,
  key: SettingsKey,
): Promise<Record<string, unknown> | null> {
  const doc = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", key))
    .first();
  if (!doc || typeof doc.value !== "object" || doc.value === null) return null;
  return doc.value as Record<string, unknown>;
}

/** Write a settings document for a key. */
export async function setSetting(
  ctx: MutationCtx,
  key: SettingsKey,
  value: Record<string, unknown>,
) {
  const existing = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", key))
    .first();
  if (existing) {
    await ctx.db.patch(existing._id, { value });
  } else {
    await ctx.db.insert("settings", { key, value });
  }
}

export function str(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() !== "" ? v : undefined;
}

export function num(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

export function bool(v: unknown, fallback = false): boolean {
  return typeof v === "boolean" ? v : fallback;
}

export function arr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** Increments a numeric counter stored in settings and returns the new value. */
export async function nextCounter(ctx: MutationCtx, name: string): Promise<number> {
  const counters = (await getSetting(ctx, "counters")) ?? {};
  const next = (typeof counters[name] === "number" ? (counters[name] as number) : 0) + 1;
  await setSetting(ctx, "counters", { ...counters, [name]: next });
  return next;
}

export function orderNumberFor(counter: number): string {
  return `ORD-${String(counter).padStart(5, "0")}`;
}

export function isOrderId(value: string): value is Id<"orders"> {
  return value.startsWith("j") && value.length >= 15;
}
