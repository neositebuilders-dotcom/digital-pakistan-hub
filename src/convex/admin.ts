import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireAdmin, getSetting, str } from "./helpers";
import { statusLabel } from "./orders";
import { sendOrderEmail, notifyBusiness, emailShell, orderSummaryHtml } from "./notify";
import type { Doc } from "./_generated/dataModel";

// ---- Dashboard ------------------------------------------------------------

export const dashboardStats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const orders = await ctx.db.query("orders").collect();
    const users = await ctx.db.query("users").collect();
    const products = await ctx.db.query("products").collect();

    const approved = orders.filter((o) => o.paymentStatus === "approved");
    const totalRevenue = approved.reduce((s, o) => s + o.total, 0);
    const now = Date.now();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todaySales = approved
      .filter((o) => (o.approvedAt ?? 0) >= startOfDay.getTime())
      .reduce((s, o) => s + o.total, 0);

    // last 14 days revenue (by approval date)
    const days: { date: string; label: string; revenue: number; orders: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const next = new Date(d);
      next.setDate(d.getDate() + 1);
      const rev = approved
        .filter((o) => (o.approvedAt ?? 0) >= d.getTime() && (o.approvedAt ?? 0) < next.getTime())
        .reduce((s, o) => s + o.total, 0);
      const count = approved.filter(
        (o) => (o.approvedAt ?? 0) >= d.getTime() && (o.approvedAt ?? 0) < next.getTime(),
      ).length;
      days.push({
        date: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
        revenue: rev,
        orders: count,
      });
    }

    // top products by quantity sold (approved)
    const productCounts = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of approved) {
      for (const item of o.items) {
        const cur = productCounts.get(item.productId) ?? {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.price * item.quantity;
        productCounts.set(item.productId, cur);
      }
    }
    const topProducts = [...productCounts.values()]
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    const statusCounts = {
      pending: orders.filter((o) => o.paymentStatus === "pending").length,
      submitted: orders.filter((o) => o.paymentStatus === "submitted").length,
      info_requested: orders.filter((o) => o.paymentStatus === "info_requested").length,
      approved: approved.length,
      rejected: orders.filter((o) => o.paymentStatus === "rejected").length,
    };

    const recentOrders = [...orders]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 8)
      .map((o) => ({
        _id: o._id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        total: o.total,
        paymentStatus: o.paymentStatus,
        paymentMethod: o.paymentMethod ?? null,
        createdAt: o.createdAt,
      }));

    const recentPayments = orders
      .filter((o) => o.paymentStatus === "submitted")
      .sort((a, b) => (b.paymentSubmittedAt ?? 0) - (a.paymentSubmittedAt ?? 0))
      .slice(0, 6)
      .map((o) => ({
        _id: o._id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        total: o.total,
        paymentMethod: o.paymentMethod ?? null,
        transactionId: o.transactionId ?? "",
        paymentSubmittedAt: o.paymentSubmittedAt ?? 0,
      }));

    return {
      totalRevenue,
      todaySales,
      totalOrders: orders.length,
      statusCounts,
      totalCustomers: users.filter((u) => u.role !== "admin").length,
      totalProducts: products.length,
      publishedProducts: products.filter((p) => p.isPublished).length,
      topProducts,
      chartData: days,
      recentOrders,
      recentPayments,
      pendingCount: statusCounts.submitted + statusCounts.pending + statusCounts.info_requested,
    };
  },
});

// ---- Orders ---------------------------------------------------------------

export const listOrders = query({
  args: {
    status: v.optional(v.string()),
    search: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    let orders = await ctx.db.query("orders").collect();
    if (args.status && args.status !== "all") {
      orders = orders.filter((o) => o.paymentStatus === args.status);
    }
    const search = args.search?.trim().toLowerCase();
    if (search) {
      orders = orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(search) ||
          o.customerName.toLowerCase().includes(search) ||
          o.customerEmail.toLowerCase().includes(search) ||
          (o.transactionId ?? "").toLowerCase().includes(search),
      );
    }
    orders.sort((a, b) => b.createdAt - a.createdAt);
    return orders.slice(0, args.limit ?? 200).map((o) => ({
      _id: o._id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      total: o.total,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod ?? null,
      transactionId: o.transactionId ?? "",
      itemNames: o.items.map((i) => i.name),
      createdAt: o.createdAt,
      paymentSubmittedAt: o.paymentSubmittedAt ?? null,
    }));
  },
});

/** Full order detail with resolved screenshot (admin only). */
export const getOrder = query({
  args: { id: v.id("orders") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const order = await ctx.db.get(args.id);
    if (!order) return null;
    let screenshotUrl: string | null = null;
    if (order.screenshotStorageId) {
      screenshotUrl = await ctx.storage.getUrl(order.screenshotStorageId);
    }
    const customer = await ctx.db.get(order.userId);
    return {
      ...order,
      screenshotUrl,
      customer: {
        name: customer?.name ?? "",
        email: customer?.email ?? "",
        phone: customer?.phone ?? "",
        role: customer?.role ?? "user",
        createdAt: customer?._creationTime ?? 0,
      },
    };
  },
});

export const updateOrderStatus = mutation({
  args: {
    orderId: v.id("orders"),
    status: v.union(
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("info_requested"),
      v.literal("submitted"),
      v.literal("pending"),
    ),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!order) throw new Error("Order not found.");

    const now = Date.now();
    const notes = order.notes ?? [];
    const note = args.note?.trim();
    if (note) {
      notes.push({ text: note, by: "admin", at: now });
    }
    const patch: Record<string, unknown> = {
      paymentStatus: args.status,
      notes,
    };
    if (note && args.status === "info_requested") patch.adminNote = note;
    if (args.status === "approved") {
      patch.approvedAt = now;
      patch.downloadGranted = true;
    }
    if (args.status === "rejected") {
      patch.rejectedAt = now;
      if (note) patch.adminNote = note;
    }

    await ctx.db.patch(order._id, patch);

    // Emails
    const general = (await getSetting(ctx, "general")) ?? {};
    const siteName = str(general.siteName) ?? "Store";
    const adminName = admin.name ?? "Store admin";

    if (args.status === "approved") {
      const html = emailShell(
        `Payment approved — downloads ready 🎉`,
        `<p>Hi ${order.customerName},</p>` +
          `<p>Your payment for order <strong>${order.orderNumber}</strong> (${order.total.toLocaleString()} PKR) has been verified and approved by ${adminName}.</p>` +
          `<p>Your downloads are now unlocked. Visit your dashboard → Downloads to get them.</p>` +
          orderSummaryHtml(order),
        siteName,
      );
      await sendOrderEmail(
        ctx,
        order.customerEmail,
        `Payment approved — ${order.orderNumber} downloads ready`,
        html,
        `Payment approved for ${order.orderNumber}. Downloads are ready.`,
      );
    } else if (args.status === "rejected") {
      const reason = note ?? "Please review your payment details and try again.";
      const html = emailShell(
        `Payment not verified — ${order.orderNumber}`,
        `<p>Hi ${order.customerName},</p>` +
          `<p>Unfortunately we could not verify the payment for order <strong>${order.orderNumber}</strong>.</p>` +
          `<p><strong>Reason:</strong> ${reason}</p>` +
          `<p>You can submit a new payment screenshot and transaction ID from your order page.</p>`,
        siteName,
      );
      await sendOrderEmail(
        ctx,
        order.customerEmail,
        `Payment needs attention — ${order.orderNumber}`,
        html,
        `Payment rejected for ${order.orderNumber}: ${reason}`,
      );
    } else if (args.status === "info_requested") {
      const html = emailShell(
        `More info needed — ${order.orderNumber}`,
        `<p>Hi ${order.customerName},</p>` +
          `<p>We need more information to verify your payment for order <strong>${order.orderNumber}</strong>.</p>` +
          `<p><strong>Note:</strong> ${note ?? "Please re-upload your payment screenshot."}</p>` +
          `<p>Please submit a new payment screenshot from your order page.</p>`,
        siteName,
      );
      await sendOrderEmail(
        ctx,
        order.customerEmail,
        `More info needed — ${order.orderNumber}`,
        html,
        `More information needed for ${order.orderNumber}: ${note ?? ""}`,
      );
    }

    const emailSettings = (await getSetting(ctx, "email")) ?? {};
    if (str(emailSettings.businessEmail) && emailSettings.notifyPaymentApproved !== false && args.status === "approved") {
      await notifyBusiness(ctx, `Payment approved: ${order.orderNumber}`, emailShell(
        `Payment approved`,
        `<p>Order <strong>${order.orderNumber}</strong> was approved by ${adminName}.</p>` + orderSummaryHtml(order),
        siteName,
      ));
    }
    if (str(emailSettings.businessEmail) && emailSettings.notifyPaymentRejected !== false && args.status === "rejected") {
      await notifyBusiness(ctx, `Payment rejected: ${order.orderNumber}`, emailShell(
        `Payment rejected`,
        `<p>Order <strong>${order.orderNumber}</strong> was rejected by ${adminName}.</p>` +
          (note ? `<p>Reason: ${note}</p>` : ""),
        siteName,
      ));
    }

    return { ok: true };
  },
});

/** Toggle manual download access (grant / revoke) without changing status. */
export const setDownloadGrant = mutation({
  args: { orderId: v.id("orders"), granted: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!order) throw new Error("Order not found.");
    await ctx.db.patch(order._id, {
      downloadGranted: args.granted,
      notes: [
        ...(order.notes ?? []),
        {
          text: args.granted ? "Download access manually granted" : "Download access revoked",
          by: "admin",
          at: Date.now(),
        },
      ],
    });
    return { ok: true };
  },
});

// ---- Customers ------------------------------------------------------------

export const listCustomers = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    const orders = await ctx.db.query("orders").collect();

    const byUser = new Map<string, Doc<"orders">[]>();
    for (const o of orders) {
      const list = byUser.get(o.userId) ?? [];
      list.push(o);
      byUser.set(o.userId, list);
    }

    const search = args.search?.trim().toLowerCase();
    const customers = users
      .filter((u) => u.role !== "admin")
      .map((u) => {
        const userOrders = byUser.get(u._id) ?? [];
        const approvedOrders = userOrders.filter((o) => o.paymentStatus === "approved");
        const totalSpend = approvedOrders.reduce((s, o) => s + o.total, 0);
        return {
          _id: u._id,
          name: u.name ?? "",
          email: u.email ?? "",
          phone: u.phone ?? "",
          createdAt: u._creationTime,
          totalOrders: userOrders.length,
          approvedOrders: approvedOrders.length,
          totalSpend,
          purchasedProducts: approvedOrders.flatMap((o) => o.items.map((i) => i.name)),
        };
      })
      .filter(
        (c) =>
          !search ||
          c.name.toLowerCase().includes(search) ||
          c.email.toLowerCase().includes(search) ||
          (c.phone ?? "").toLowerCase().includes(search),
      )
      .sort((a, b) => b.totalSpend - a.totalSpend);

    return customers;
  },
});

export { statusLabel };
