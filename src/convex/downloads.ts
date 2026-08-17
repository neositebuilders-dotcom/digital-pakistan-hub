import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireUser } from "./helpers";
import type { Doc } from "./_generated/dataModel";

interface DownloadGroup {
  orderId: string;
  orderNumber: string;
  approvedAt: number;
  productId: string;
  productName: string;
  productSlug: string;
  files: {
    fileName: string;
    storageId: string;
    size: number;
    url: string;
    downloads: number;
    limit: number | null;
    remaining: number | null;
  }[];
}

/**
 * All products the current user can download: every approved order item,
 * with resolved (unguessable) storage URLs and download-count limits.
 * Authorization is checked here, server-side — nobody else can resolve URLs.
 */
export const getDownloads = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    const approved = orders.filter(
      (o) => o.paymentStatus === "approved" && o.downloadGranted,
    );
    if (!approved.length) return [];

    const logs = await ctx.db.query("downloadLogs").collect();
    const products = await Promise.all(
      [...new Set(approved.flatMap((o) => o.items.map((i) => i.productId)))].map((id) =>
        ctx.db.get(id),
      ),
    );
    const productMap = new Map(
      products.filter((p): p is NonNullable<typeof p> => !!p).map((p) => [p._id, p]),
    );

    const groups: DownloadGroup[] = [];
    for (const order of approved) {
      for (const item of order.items) {
        const product = productMap.get(item.productId);
        if (!product) continue;
        const files = [];
        for (const f of product.files ?? []) {
          const url = await ctx.storage.getUrl(f.storageId);
          if (!url) continue;
          const downloads = logs.filter(
            (l) =>
              l.userId === user._id &&
              l.orderId === order._id &&
              l.productId === product._id &&
              l.storageId === f.storageId,
          ).length;
          const limit = product.downloadLimit ?? null;
          files.push({
            fileName: f.name,
            storageId: f.storageId,
            size: f.size,
            url,
            downloads,
            limit,
            remaining: limit !== null ? Math.max(0, limit - downloads) : null,
          });
        }
        if (files.length === 0) continue;
        groups.push({
          orderId: order._id,
          orderNumber: order.orderNumber,
          approvedAt: order.approvedAt ?? order.createdAt,
          productId: product._id,
          productName: product.name,
          productSlug: product.slug,
          files,
        });
      }
    }
    return groups;
  },
});

/** Record a download after the client follows the link. Enforces the limit. */
export const recordDownload = mutation({
  args: {
    orderId: v.id("orders"),
    productId: v.id("products"),
    storageId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!order || order.userId !== user._id) {
      throw new Error("Order not found.");
    }
    if (order.paymentStatus !== "approved" || !order.downloadGranted) {
      throw new Error("Downloads are available after payment verification.");
    }
    const product = await ctx.db.get(args.productId);
    if (!product) throw new Error("Product not found.");
    const file = (product.files ?? []).find((f) => f.storageId === args.storageId);
    if (!file) throw new Error("File not found.");

    const logs = await ctx.db.query("downloadLogs").collect();
    const count = logs.filter(
      (l) =>
        l.userId === user._id &&
        l.orderId === order._id &&
        l.productId === product._id &&
        l.storageId === args.storageId,
    ).length;

    const limit = product.downloadLimit ?? null;
    if (limit !== null && count >= limit) {
      throw new Error("Download limit reached for this file.");
    }

    await ctx.db.insert("downloadLogs", {
      userId: user._id,
      orderId: order._id,
      productId: product._id,
      fileName: file.name,
      storageId: args.storageId,
      downloadedAt: Date.now(),
    });
    return { ok: true };
  },
});

/** Admin: download history for a user (customer management). */
export const adminDownloadHistory = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (user.role !== "admin") throw new Error("Admin access required.");
    const logs = await ctx.db
      .query("downloadLogs")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    return logs.sort((a, b) => b.downloadedAt - a.downloadedAt);
  },
});

export type { DownloadGroup };
