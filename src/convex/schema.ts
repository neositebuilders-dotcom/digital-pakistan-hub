import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

// ---- Shared validators ----------------------------------------------------

export const mediaValidator = v.object({
  storageId: v.optional(v.string()),
  url: v.optional(v.string()),
});

export const productFileValidator = v.object({
  name: v.string(),
  storageId: v.string(),
  size: v.number(), // bytes
  format: v.optional(v.string()),
});

export const paymentMethodValidator = v.union(
  v.literal("bank"),
  v.literal("easypaisa"),
  v.literal("jazzcash"),
);

export const orderStatusValidator = v.union(
  v.literal("pending"), // order created, payment not submitted yet
  v.literal("submitted"), // payment submitted, awaiting admin verification
  v.literal("approved"), // payment verified, downloads granted
  v.literal("rejected"), // payment rejected
  v.literal("info_requested"), // admin asked for a new screenshot / more info
);

export type OrderStatus = Infer<typeof orderStatusValidator>;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove
      phone: v.optional(v.string()), // phone / whatsapp number
    }).index("email", ["email"]), // index for the email. do not remove or modify

    // ---- Store -------------------------------------------------------------

    categories: defineTable({
      name: v.string(),
      slug: v.string(),
      description: v.optional(v.string()),
      icon: v.optional(v.string()), // lucide icon name
      isActive: v.boolean(),
      sortOrder: v.number(),
    }).index("by_slug", ["slug"]),

    products: defineTable({
      categoryId: v.optional(v.id("categories")),
      name: v.string(),
      slug: v.string(),
      shortDescription: v.optional(v.string()),
      description: v.optional(v.string()), // long description (plain text / simple markup)
      price: v.number(), // PKR, integer
      salePrice: v.optional(v.number()), // PKR, integer
      currency: v.optional(v.string()), // e.g. "PKR"
      tags: v.optional(v.array(v.string())),
      featured: v.boolean(),
      bestseller: v.boolean(),
      isPublished: v.boolean(),
      thumbnail: v.optional(mediaValidator),
      gallery: v.optional(v.array(mediaValidator)),
      files: v.optional(v.array(productFileValidator)),
      format: v.optional(v.string()), // e.g. "PDF", "ZIP", "XLSX"
      fileSize: v.optional(v.string()), // human friendly total size, e.g. "12 MB"
      features: v.optional(v.array(v.string())),
      whatsIncluded: v.optional(v.array(v.string())),
      license: v.optional(v.string()),
      requirements: v.optional(v.string()),
      demoUrl: v.optional(v.string()),
      purchaseOnce: v.optional(v.boolean()), // prevent duplicate purchases (default true)
      downloadLimit: v.optional(v.number()), // max downloads per file, undefined = unlimited
      createdAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_category", ["categoryId"])
      .index("by_published", ["isPublished"]),

    orders: defineTable({
      orderNumber: v.string(),
      userId: v.id("users"),
      customerName: v.string(),
      customerEmail: v.string(),
      customerPhone: v.optional(v.string()),
      items: v.array(
        v.object({
          productId: v.id("products"),
          name: v.string(),
          slug: v.string(),
          thumbnailUrl: v.optional(v.string()),
          price: v.number(), // unit price paid (after product discount)
          quantity: v.number(),
        }),
      ),
      subtotal: v.number(),
      discount: v.number(),
      couponCode: v.optional(v.string()),
      total: v.number(),
      currency: v.optional(v.string()),
      paymentMethod: v.optional(paymentMethodValidator),
      transactionId: v.optional(v.string()),
      screenshotStorageId: v.optional(v.string()),
      paymentStatus: orderStatusValidator,
      paymentSubmittedAt: v.optional(v.number()),
      approvedAt: v.optional(v.number()),
      rejectedAt: v.optional(v.number()),
      adminNote: v.optional(v.string()), // visible to the customer
      notes: v.optional(
        v.array(
          v.object({
            text: v.string(),
            by: v.string(), // "admin" | "system"
            at: v.number(),
          }),
        ),
      ),
      downloadGranted: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_status", ["paymentStatus"])
      .index("by_orderNumber", ["orderNumber"]),

    coupons: defineTable({
      code: v.string(),
      type: v.union(v.literal("percent"), v.literal("fixed")),
      value: v.number(), // percent (1-100) or fixed PKR amount
      productIds: v.optional(v.array(v.id("products"))),
      categoryIds: v.optional(v.array(v.id("categories"))),
      minOrderAmount: v.optional(v.number()),
      maxUses: v.optional(v.number()),
      usedCount: v.number(),
      expiresAt: v.optional(v.number()),
      isActive: v.boolean(),
      createdAt: v.number(),
    }).index("by_code", ["code"]),

    settings: defineTable({
      key: v.string(),
      value: v.any(),
    }).index("by_key", ["key"]),

    reviews: defineTable({
      productId: v.id("products"),
      userId: v.id("users"),
      name: v.string(),
      rating: v.number(), // 1-5
      comment: v.optional(v.string()),
      isApproved: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_product", ["productId"])
      .index("by_user", ["userId"]),

    downloadLogs: defineTable({
      userId: v.id("users"),
      orderId: v.id("orders"),
      productId: v.id("products"),
      fileName: v.string(),
      storageId: v.string(),
      downloadedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_order", ["orderId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
