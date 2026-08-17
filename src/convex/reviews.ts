import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireUser, requireAdmin } from "./helpers";

/** Approved reviews for a product (also returned by product detail). */
export const listForProduct = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_product", (q) => q.eq("productId", args.productId))
      .collect();
    return reviews
      .filter((r) => r.isApproved)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        _id: r._id,
        name: r.name,
        rating: r.rating,
        comment: r.comment ?? "",
        createdAt: r.createdAt,
      }));
  },
});

/** Add a review — only customers with an approved purchase of the product. */
export const add = mutation({
  args: {
    productId: v.id("products"),
    rating: v.number(),
    comment: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (args.rating < 1 || args.rating > 5) throw new Error("Rating must be between 1 and 5.");
    const product = await ctx.db.get(args.productId);
    if (!product) throw new Error("Product not found.");

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const purchased = orders.some(
      (o) =>
        o.paymentStatus === "approved" &&
        o.items.some((i) => i.productId === args.productId),
    );
    if (!purchased) {
      throw new Error("Only verified buyers can review this product.");
    }

    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_product", (q) => q.eq("productId", args.productId))
      .collect();
    if (existing.some((r) => r.userId === user._id)) {
      throw new Error("You have already reviewed this product.");
    }

    await ctx.db.insert("reviews", {
      productId: args.productId,
      userId: user._id,
      name: user.name ?? user.email ?? "Customer",
      rating: Math.round(args.rating),
      comment: args.comment?.trim(),
      isApproved: true,
      createdAt: Date.now(),
    });
    return { ok: true };
  },
});

/** Admin: all reviews for moderation. */
export const listAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const reviews = await ctx.db.query("reviews").collect();
    return reviews.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const setApproved = mutation({
  args: { id: v.id("reviews"), isApproved: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.id, { isApproved: args.isApproved });
    return { ok: true };
  },
});

export const remove = mutation({
  args: { id: v.id("reviews") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
    return { ok: true };
  },
});
