import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { requireAdmin } from "./helpers";

export interface CouponItem {
  productId: string;
  price: number;
  quantity: number;
  categoryId?: string;
}

/** Compute the discount a coupon provides for a given set of cart items. */
export function computeCouponDiscount(coupon: Doc<"coupons">, items: CouponItem[]): number {
  const productTargets = coupon.productIds ?? [];
  const categoryTargets = coupon.categoryIds ?? [];
  const targeted = productTargets.length > 0 || categoryTargets.length > 0;

  let eligibleSubtotal = 0;
  for (const item of items) {
    const matches =
      productTargets.includes(item.productId as never) ||
      (item.categoryId !== undefined &&
        categoryTargets.includes(item.categoryId as never));
    if (!targeted || matches) {
      eligibleSubtotal += item.price * item.quantity;
    }
  }
  if (eligibleSubtotal <= 0) return 0;
  if (coupon.type === "percent") return Math.round((eligibleSubtotal * coupon.value) / 100);
  return Math.min(coupon.value, eligibleSubtotal);
}

/** Validate a coupon code against an order's contents. */
export const validate = query({
  args: {
    code: v.string(),
    subtotal: v.number(),
    items: v.array(
      v.object({
        productId: v.id("products"),
        price: v.number(),
        quantity: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const coupon = await ctx.db
      .query("coupons")
      .withIndex("by_code", (q) => q.eq("code", args.code.trim().toUpperCase()))
      .first();
    if (!coupon) return { valid: false as const, message: "Invalid coupon code." };

    const now = Date.now();
    if (!coupon.isActive) return { valid: false as const, message: "This coupon is no longer active." };
    if (coupon.expiresAt && coupon.expiresAt < now)
      return { valid: false as const, message: "This coupon has expired." };
    if (coupon.maxUses !== undefined && coupon.usedCount >= coupon.maxUses)
      return { valid: false as const, message: "This coupon has reached its usage limit." };
    if (coupon.minOrderAmount !== undefined && args.subtotal < coupon.minOrderAmount)
      return {
        valid: false as const,
        message: `Minimum order of Rs ${coupon.minOrderAmount.toLocaleString()} required for this coupon.`,
      };

    const productDocs = await Promise.all(args.items.map((i) => ctx.db.get(i.productId)));
    const items: CouponItem[] = args.items.map((i, idx) => ({
      productId: i.productId,
      price: i.price,
      quantity: i.quantity,
      categoryId: productDocs[idx]?.categoryId,
    }));

    const discount = computeCouponDiscount(coupon, items);
    if (discount <= 0)
      return {
        valid: false as const,
        message: "This coupon does not apply to the items in your cart.",
      };

    return {
      valid: true as const,
      discount,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      message:
        coupon.type === "percent"
          ? `${coupon.value}% off applied`
          : `Rs ${coupon.value.toLocaleString()} off applied`,
    };
  },
});

// ---- Admin CRUD -----------------------------------------------------------

export const listAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const coupons = await ctx.db.query("coupons").collect();
    return coupons.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const create = mutation({
  args: {
    code: v.string(),
    type: v.union(v.literal("percent"), v.literal("fixed")),
    value: v.number(),
    productIds: v.optional(v.array(v.id("products"))),
    categoryIds: v.optional(v.array(v.id("categories"))),
    minOrderAmount: v.optional(v.number()),
    maxUses: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const code = args.code.trim().toUpperCase();
    if (!code) throw new Error("Coupon code is required.");
    if (args.value <= 0) throw new Error("Coupon value must be greater than 0.");
    if (args.type === "percent" && args.value > 100) {
      throw new Error("Percentage discounts cannot exceed 100%.");
    }
    const existing = await ctx.db
      .query("coupons")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (existing) throw new Error("A coupon with this code already exists.");
    await ctx.db.insert("coupons", {
      code,
      type: args.type,
      value: args.value,
      productIds: args.productIds,
      categoryIds: args.categoryIds,
      minOrderAmount: args.minOrderAmount,
      maxUses: args.maxUses,
      expiresAt: args.expiresAt,
      isActive: true,
      usedCount: 0,
      createdAt: Date.now(),
    });
    return { ok: true };
  },
});

export const update = mutation({
  args: {
    id: v.id("coupons"),
    code: v.optional(v.string()),
    type: v.optional(v.union(v.literal("percent"), v.literal("fixed"))),
    value: v.optional(v.number()),
    productIds: v.optional(v.array(v.id("products"))),
    categoryIds: v.optional(v.array(v.id("categories"))),
    minOrderAmount: v.optional(v.number()),
    maxUses: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { id, ...patch } = args;
    const coupon = await ctx.db.get(id);
    if (!coupon) throw new Error("Coupon not found.");
    if (patch.code !== undefined) patch.code = patch.code.trim().toUpperCase();
    await ctx.db.patch(id, patch as never);
    return { ok: true };
  },
});

export const remove = mutation({
  args: { id: v.id("coupons") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
    return { ok: true };
  },
});
