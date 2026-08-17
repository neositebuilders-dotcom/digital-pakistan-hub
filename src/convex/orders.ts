import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { paymentMethodValidator } from "./schema";
import {
  requireUser,
  getSetting,
  nextCounter,
  orderNumberFor,
  str,
  arr,
} from "./helpers";
import { computeCouponDiscount } from "./coupons";
import { sendOrderEmail, notifyBusiness, orderSummaryHtml, emailShell } from "./notify";
import type { Doc } from "./_generated/dataModel";

export const statusLabel: Record<string, string> = {
  pending: "Awaiting payment",
  submitted: "Pending verification",
  info_requested: "More info needed",
  approved: "Payment approved",
  rejected: "Payment rejected",
};

/** Create an order from the cart. Server recomputes all pricing. */
export const create = mutation({
  args: {
    items: v.array(
      v.object({
        productId: v.id("products"),
        quantity: v.number(),
      }),
    ),
    customerName: v.string(),
    customerEmail: v.string(),
    customerPhone: v.optional(v.string()),
    couponCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!args.items.length) throw new Error("Your cart is empty.");

    const products = await Promise.all(args.items.map((i) => ctx.db.get(i.productId)));
    const orderItems: Doc<"orders">["items"] = [];
    let subtotal = 0;

    for (let idx = 0; idx < args.items.length; idx++) {
      const product = products[idx];
      const quantity = Math.max(1, Math.min(10, Math.floor(args.items[idx].quantity)));
      if (!product || !product.isPublished) {
        throw new Error("One of the products in your cart is no longer available.");
      }
      const unitPrice = product.salePrice && product.salePrice > 0 ? Math.min(product.salePrice, product.price) : product.price;
      orderItems.push({
        productId: product._id,
        name: product.name,
        slug: product.slug,
        thumbnailUrl: product.thumbnail?.url ?? "",
        price: unitPrice,
        quantity,
      });
      subtotal += unitPrice * quantity;
    }

    // Prevent duplicate purchases for once-only products
    const myOrders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const item of orderItems) {
      const product = products.find((p) => p?._id === item.productId);
      if (product?.purchaseOnce === false) continue;
      const purchased = myOrders.some(
        (o) =>
          o.paymentStatus === "approved" &&
          o.items.some((oi) => oi.productId === item.productId),
      );
      if (purchased) {
        throw new Error(
          `You already purchased "${item.name}". Digital products are a one-time purchase.`,
        );
      }
    }

    // Coupon
    let discount = 0;
    let couponCode: string | undefined;
    if (args.couponCode && args.couponCode.trim()) {
      const coupon = await ctx.db
        .query("coupons")
        .withIndex("by_code", (q) => q.eq("code", args.couponCode!.trim().toUpperCase()))
        .first();
      if (coupon) {
        const itemsForCoupon = args.items.map((i, idx) => ({
          productId: i.productId,
          price: orderItems[idx]!.price,
          quantity: orderItems[idx]!.quantity,
          categoryId: products[idx]?.categoryId,
        }));
        discount = computeCouponDiscount(coupon, itemsForCoupon);
        couponCode = coupon.code;
        if (discount > 0) {
          await ctx.db.patch(coupon._id, { usedCount: coupon.usedCount + 1 });
        }
      }
    }
    const total = Math.max(0, subtotal - discount);
    const counter = await nextCounter(ctx, "orders");
    const orderNumber = orderNumberFor(counter);
    const now = Date.now();

    const orderId = await ctx.db.insert("orders", {
      orderNumber,
      userId: user._id,
      customerName: args.customerName.trim(),
      customerEmail: args.customerEmail.trim(),
      customerPhone: args.customerPhone?.trim(),
      items: orderItems,
      subtotal,
      discount,
      couponCode,
      total,
      currency: "PKR",
      paymentStatus: "pending",
      downloadGranted: false,
      notes: [{ text: "Order created", by: "system", at: now }],
      createdAt: now,
    });

    const order = await ctx.db.get(orderId);
    if (!order) throw new Error("Order could not be created.");
    const summaryHtml = orderSummaryHtml(order);

    // Emails
    const general = (await getSetting(ctx, "general")) ?? {};
    const siteName = str(general.siteName) ?? "Store";
    const customerHtml = emailShell(
      `Order ${orderNumber} received`,
      summaryHtml +
        `<p><strong>Next step:</strong> Pay the total of <strong>${total.toLocaleString()} PKR</strong> using Bank Transfer, Easypaisa or JazzCash, then upload your payment screenshot with the Transaction ID on your order page.</p>` +
        `<p style="margin-top:16px;padding:12px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;">Your downloads unlock automatically once payment is verified.</p>`,
      siteName,
    );
    await sendOrderEmail(
      ctx,
      args.customerEmail,
      `Order ${orderNumber} received — ${siteName}`,
      customerHtml,
      `Order ${orderNumber} received. Total: ${total} PKR.`,
    );

    const emailSettings = (await getSetting(ctx, "email")) ?? {};
    if (str(emailSettings.businessEmail) && emailSettings.notifyNewOrder !== false) {
      await notifyBusiness(
        ctx,
        `New order ${orderNumber}`,
        emailShell(
          `New order ${orderNumber}`,
          `<p>Customer: ${order.customerName} (${order.customerEmail}${order.customerPhone ? `, ${order.customerPhone}` : ""})</p>` +
            summaryHtml,
          siteName,
        ),
      );
    }

    return { orderId, orderNumber, total };
  },
});

/** Customer submits payment proof (screenshot + transaction id) for verification. */
export const submitPayment = mutation({
  args: {
    orderId: v.id("orders"),
    paymentMethod: paymentMethodValidator,
    transactionId: v.string(),
    screenshotStorageId: v.string(),
    customerPhone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!order || order.userId !== user._id) {
      throw new Error("Order not found.");
    }
    if (order.paymentStatus === "approved") {
      throw new Error("This order is already approved.");
    }
    if (!args.transactionId.trim()) {
      throw new Error("Please enter the Transaction / Reference ID.");
    }
    if (!args.screenshotStorageId) {
      throw new Error("Please upload your payment screenshot.");
    }

    // Ensure the selected payment method is enabled
    const payments = (await getSetting(ctx, "payments")) ?? {};
    const enabled = arr(payments.enabledMethods);
    if (enabled.length && !enabled.includes(args.paymentMethod)) {
      throw new Error("This payment method is currently disabled.");
    }

    const now = Date.now();
    await ctx.db.patch(order._id, {
      paymentMethod: args.paymentMethod,
      transactionId: args.transactionId.trim(),
      screenshotStorageId: args.screenshotStorageId,
      customerPhone: args.customerPhone?.trim() || order.customerPhone,
      paymentStatus: "submitted",
      paymentSubmittedAt: now,
      adminNote: undefined,
      notes: [
        ...(order.notes ?? []),
        {
          text: `Payment submitted via ${args.paymentMethod} (TID: ${args.transactionId.trim()})`,
          by: "system",
          at: now,
        },
      ],
    });

    // Emails
    const general = (await getSetting(ctx, "general")) ?? {};
    const siteName = str(general.siteName) ?? "Store";
    const customerHtml = emailShell(
      `Payment submitted for ${order.orderNumber}`,
      `<p>We received your payment submission for <strong>${order.orderNumber}</strong> (${order.total.toLocaleString()} PKR).</p>` +
        `<p>Our team will verify your payment — usually within a few hours. You'll get an email the moment your downloads are unlocked.</p>`,
      siteName,
    );
    await sendOrderEmail(
      ctx,
      order.customerEmail,
      `Payment submitted — ${order.orderNumber}`,
      customerHtml,
      `Payment submitted for ${order.orderNumber}. We will verify it shortly.`,
    );

    const emailSettings = (await getSetting(ctx, "email")) ?? {};
    if (str(emailSettings.businessEmail) && emailSettings.notifyNewPayment !== false) {
      await notifyBusiness(
        ctx,
        `💳 Payment to verify: ${order.orderNumber}`,
        emailShell(
          `Payment submitted: ${order.orderNumber}`,
          `<p><strong>Amount:</strong> ${order.total.toLocaleString()} PKR</p>` +
            `<p><strong>Method:</strong> ${args.paymentMethod}</p>` +
            `<p><strong>Transaction ID:</strong> ${args.transactionId}</p>` +
            `<p><strong>Customer:</strong> ${order.customerName} (${order.customerEmail}${order.customerPhone ? `, ${order.customerPhone}` : ""})</p>` +
            `<p>Open the admin panel → Orders → ${order.orderNumber} to review the screenshot and approve or reject.</p>`,
          siteName,
        ),
      );
    }

    return { ok: true, status: "submitted" };
  },
});

/** Resolved payment instructions for an order page. */
export const paymentInfo = query({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!order || order.userId !== user._id) return null;

    const payments = (await getSetting(ctx, "payments")) ?? {};
    const enabled = arr(payments.enabledMethods);
    return {
      enabledMethods: enabled.length ? enabled : ["bank", "easypaisa", "jazzcash"],
      bank: (payments.bank as Record<string, unknown>) ?? {},
      easypaisa: (payments.easypaisa as Record<string, unknown>) ?? {},
      jazzcash: (payments.jazzcash as Record<string, unknown>) ?? {},
    };
  },
});

/** A single order (customer scoped) with resolved screenshot URL. */
export const getMyOrder = query({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!order || order.userId !== user._id) return null;
    let screenshotUrl: string | null = null;
    if (order.screenshotStorageId) {
      screenshotUrl = await ctx.storage.getUrl(order.screenshotStorageId);
    }
    return { ...order, screenshotUrl };
  },
});

/** All of the current user's orders, newest first. */
export const myOrders = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    return orders
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((o) => ({
        _id: o._id,
        orderNumber: o.orderNumber,
        total: o.total,
        paymentStatus: o.paymentStatus,
        paymentMethod: o.paymentMethod ?? null,
        createdAt: o.createdAt,
        approvedAt: o.approvedAt ?? null,
        itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
        itemNames: o.items.map((i) => i.name),
      }));
  },
});
