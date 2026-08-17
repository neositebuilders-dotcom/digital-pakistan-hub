import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireAdmin } from "./helpers";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Active categories with published product counts (storefront). */
export const listActive = query({
  args: {},
  handler: async (ctx) => {
    const categories = await ctx.db.query("categories").collect();
    const active = categories
      .filter((c) => c.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const products = await ctx.db
      .query("products")
      .withIndex("by_published", (q) => q.eq("isPublished", true))
      .collect();
    const counts = new Map<string, number>();
    for (const p of products) {
      if (p.categoryId) {
        counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
      }
    }
    return active.map((c) => ({
      _id: c._id,
      name: c.name,
      slug: c.slug,
      description: c.description ?? "",
      icon: c.icon ?? "",
      productCount: counts.get(c._id) ?? 0,
    }));
  },
});

/** All categories including hidden (admin). */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const categories = await ctx.db.query("categories").collect();
    return categories.sort((a, b) => a.sortOrder - b.sortOrder);
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    icon: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const name = args.name.trim();
    if (!name) throw new Error("Category name is required.");
    const slug = slugify(name);
    const existing = await ctx.db
      .query("categories")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (existing) throw new Error("A category with this name already exists.");
    const all = await ctx.db.query("categories").collect();
    const maxOrder = all.reduce((m, c) => Math.max(m, c.sortOrder), 0);
    await ctx.db.insert("categories", {
      name,
      slug,
      description: args.description ?? "",
      icon: args.icon ?? "",
      isActive: true,
      sortOrder: maxOrder + 1,
    });
    return { ok: true };
  },
});

export const update = mutation({
  args: {
    id: v.id("categories"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    icon: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(args.id);
    if (!category) throw new Error("Category not found.");
    const patch: Record<string, unknown> = {};
    if (args.name !== undefined) {
      const name = args.name.trim();
      if (!name) throw new Error("Category name is required.");
      patch.name = name;
      patch.slug = slugify(name);
    }
    if (args.description !== undefined) patch.description = args.description;
    if (args.icon !== undefined) patch.icon = args.icon;
    if (args.isActive !== undefined) patch.isActive = args.isActive;
    await ctx.db.patch(args.id, patch);
    return { ok: true };
  },
});

export const remove = mutation({
  args: { id: v.id("categories") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(args.id);
    if (!category) throw new Error("Category not found.");
    const products = await ctx.db
      .query("products")
      .withIndex("by_category", (q) => q.eq("categoryId", args.id))
      .take(1);
    if (products.length > 0) {
      throw new Error("This category still has products. Move or delete them first.");
    }
    await ctx.db.delete(args.id);
    return { ok: true };
  },
});

/** Move a category up or down in the storefront ordering. */
export const reorder = mutation({
  args: {
    id: v.id("categories"),
    direction: v.union(v.literal("up"), v.literal("down")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const category = await ctx.db.get(args.id);
    if (!category) throw new Error("Category not found.");
    const all = (await ctx.db.query("categories").collect()).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    const index = all.findIndex((c) => c._id === args.id);
    const swapIndex = args.direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= all.length) return { ok: true };
    const other = all[swapIndex];
    await ctx.db.patch(category._id, { sortOrder: other.sortOrder });
    await ctx.db.patch(other._id, { sortOrder: category.sortOrder });
    return { ok: true };
  },
});
