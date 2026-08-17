import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import {
  requireAdmin,
  requireUser,
  getSetting,
  setSetting,
  str,
  arr,
} from "./helpers";

/** Defaults used when the admin has not configured something yet. */
export const DEFAULT_GENERAL = {
  siteName: "Digital Pakistan Hub",
  tagline: "Premium digital products, delivered instantly",
  description:
    "High-quality ebooks, templates, courses and design resources made in Pakistan — pay with Bank Transfer, Easypaisa or JazzCash.",
  contactEmail: "hello@example.com",
  whatsapp: "923001234567",
  phone: "+92 300 1234567",
  logoUrl: "",
  socials: {
    facebook: "",
    instagram: "",
    tiktok: "",
    youtube: "",
  },
};

export const DEFAULT_PAYMENTS = {
  enabledMethods: ["bank", "easypaisa", "jazzcash"] as string[],
  bank: {
    bankName: "",
    accountTitle: "",
    accountNumber: "",
    iban: "",
    branch: "",
    instructions: "Transfer the exact order amount and upload the receipt below.",
  },
  easypaisa: {
    accountName: "",
    number: "",
    instructions: "Send the exact order amount via Easypaisa and upload the receipt below.",
  },
  jazzcash: {
    accountName: "",
    number: "",
    instructions: "Send the exact order amount via JazzCash and upload the receipt below.",
  },
};

export const DEFAULT_EMAIL = {
  enabled: true,
  businessEmail: "",
  senderName: "Digital Pakistan Hub",
  notifyNewOrder: true,
  notifyNewPayment: true,
  notifyPaymentApproved: true,
  notifyPaymentRejected: true,
};

export const DEFAULT_STORE = {
  currency: "PKR",
  currencyLabel: "Rs",
  defaultDownloadLimit: 5,
  orderInfo:
    "After payment, upload your payment screenshot with the Transaction ID. Your product downloads unlock once payment is verified (usually within a few hours).",
};

export const PUBLIC_SETTING_KEYS = ["general", "payments", "store"] as const;

/** Public settings shown to storefront visitors. */
export const getPublic = query({
  args: {},
  handler: async (ctx) => {
    const general = (await getSetting(ctx, "general")) ?? {};
    const payments = (await getSetting(ctx, "payments")) ?? {};
    const store = (await getSetting(ctx, "store")) ?? {};
    const products = await ctx.db.query("products").take(1);
    const hasGeneral = (await getSetting(ctx, "general")) !== null;
    const storeReady = products.length > 0 && hasGeneral;

    return {
      storeReady,
      general: {
        siteName: str(general.siteName) ?? DEFAULT_GENERAL.siteName,
        tagline: str(general.tagline) ?? DEFAULT_GENERAL.tagline,
        description: str(general.description) ?? DEFAULT_GENERAL.description,
        contactEmail: str(general.contactEmail) ?? DEFAULT_GENERAL.contactEmail,
        whatsapp: str(general.whatsapp) ?? DEFAULT_GENERAL.whatsapp,
        phone: str(general.phone) ?? DEFAULT_GENERAL.phone,
        logoUrl: str(general.logoUrl) ?? "",
        socials: (general.socials as Record<string, string>) ?? {},
      },
      payments: {
        enabledMethods: arr(payments.enabledMethods).length
          ? arr(payments.enabledMethods)
          : DEFAULT_PAYMENTS.enabledMethods,
        bank: (payments.bank as Record<string, unknown>) ?? {},
        easypaisa: (payments.easypaisa as Record<string, unknown>) ?? {},
        jazzcash: (payments.jazzcash as Record<string, unknown>) ?? {},
      },
      store: {
        currency: str(store.currency) ?? DEFAULT_STORE.currency,
        currencyLabel: str(store.currencyLabel) ?? DEFAULT_STORE.currencyLabel,
        orderInfo: str(store.orderInfo) ?? DEFAULT_STORE.orderInfo,
      },
    };
  },
});

/** Full settings for the admin panel. */
export const getAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const general = (await getSetting(ctx, "general")) ?? {};
    const payments = (await getSetting(ctx, "payments")) ?? {};
    const email = (await getSetting(ctx, "email")) ?? {};
    const store = (await getSetting(ctx, "store")) ?? {};
    return { general, payments, email, store };
  },
});

/** Update one settings section (admin only). */
export const update = mutation({
  args: {
    section: v.union(
      v.literal("general"),
      v.literal("payments"),
      v.literal("email"),
      v.literal("store"),
    ),
    value: v.any(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = (await getSetting(ctx, args.section)) ?? {};
    const merged = { ...existing, ...args.value };
    await setSetting(ctx, args.section, merged);
    return { ok: true };
  },
});

/** Current user's profile (name + phone), for convenience on the frontend. */
export const myProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return {
      name: user.name ?? "",
      email: user.email ?? "",
      phone: user.phone ?? "",
      role: user.role ?? "user",
    };
  },
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const patch: Record<string, unknown> = {};
    if (args.name !== undefined) patch.name = args.name.trim();
    if (args.phone !== undefined) patch.phone = args.phone.trim();
    await ctx.db.patch(user._id, patch);
    return { ok: true };
  },
});

/** First signed-in user to call this becomes the store admin (bootstrap). */
export const becomeAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    if (user.role === "admin") return { ok: true, role: "admin" as const };
    const admins = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .take(1);
    if (admins.length === 0) {
      await ctx.db.patch(user._id, { role: "admin" });
      return { ok: true, role: "admin" as const };
    }
    return { ok: false, role: (user.role ?? "user") as "user" | "member" };
  },
});
