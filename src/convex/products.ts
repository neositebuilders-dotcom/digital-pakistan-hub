import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { mediaValidator, productFileValidator } from "./schema";
import { requireAdmin } from "./helpers";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const productInput = {
  name: v.optional(v.string()),
  categoryId: v.optional(v.union(v.id("categories"), v.null())),
  shortDescription: v.optional(v.string()),
  description: v.optional(v.string()),
  price: v.optional(v.number()),
  salePrice: v.optional(v.union(v.number(), v.null())),
  tags: v.optional(v.array(v.string())),
  featured: v.optional(v.boolean()),
  bestseller: v.optional(v.boolean()),
  isPublished: v.optional(v.boolean()),
  thumbnail: v.optional(v.union(mediaValidator, v.null())),
  gallery: v.optional(v.array(mediaValidator)),
  files: v.optional(v.array(productFileValidator)),
  format: v.optional(v.string()),
  fileSize: v.optional(v.string()),
  features: v.optional(v.array(v.string())),
  whatsIncluded: v.optional(v.array(v.string())),
  license: v.optional(v.string()),
  requirements: v.optional(v.string()),
  demoUrl: v.optional(v.string()),
  purchaseOnce: v.optional(v.boolean()),
  downloadLimit: v.optional(v.union(v.number(), v.null())),
};

export const productInputValidator = v.object(productInput);

export type Product = Doc<"products">;

function salePriceOf(p: Doc<"products">): number | null {
  return p.salePrice && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : null;
}

function discountPercent(p: Doc<"products">): number | null {
  const sale = salePriceOf(p);
  if (sale === null || p.price <= 0) return null;
  return Math.round(((p.price - sale) / p.price) * 100);
}

export function productPublicShape(
  p: Doc<"products">,
  thumbnailUrl: string | null,
  rating: { avg: number; count: number },
  categoryName?: string,
) {
  const sale = salePriceOf(p);
  return {
    _id: p._id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription ?? "",
    price: p.price,
    salePrice: sale,
    discountPercent: discountPercent(p),
    thumbnailUrl,
    categoryId: p.categoryId ?? null,
    categoryName: categoryName ?? "",
    featured: p.featured,
    bestseller: p.bestseller,
    rating,
    format: p.format ?? "",
    fileSize: p.fileSize ?? "",
    createdAt: p.createdAt,
  };
}

async function resolveThumb(
  ctx: { storage: { getUrl: (id: string) => Promise<string | null> } },
  thumb?: { storageId?: string; url?: string },
): Promise<string | null> {
  if (thumb?.storageId) {
    return await ctx.storage.getUrl(thumb.storageId);
  }
  if (thumb?.url) return thumb.url;
  return null;
}

/** Public storefront listing with search / category / price / sort / pagination. */
export const list = query({
  args: {
    categorySlug: v.optional(v.string()),
    search: v.optional(v.string()),
    minPrice: v.optional(v.number()),
    maxPrice: v.optional(v.number()),
    sort: v.optional(v.string()), // "newest" | "price_asc" | "price_desc" | "popular" | "discount"
    offset: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 12, 60);
    const offset = args.offset ?? 0;

    let products = await ctx.db
      .query("products")
      .withIndex("by_published", (q) => q.eq("isPublished", true))
      .collect();

    let categoryId: Id<"categories"> | undefined;
    if (args.categorySlug) {
      const category = await ctx.db
        .query("categories")
        .withIndex("by_slug", (q) => q.eq("slug", args.categorySlug as string))
        .first();
      categoryId = category?._id;
      if (!category || !category.isActive) {
        return { items: [], total: 0, hasMore: false, categories: [] };
      }
    }

    const categories = await ctx.db.query("categories").collect();
    const categoryName = new Map(categories.map((c) => [c._id, c.name]));

    if (categoryId) {
      products = products.filter((p) => p.categoryId === categoryId);
    }

    const search = args.search?.trim().toLowerCase();
    if (search) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          (p.shortDescription ?? "").toLowerCase().includes(search) ||
          (p.tags ?? []).some((t) => t.toLowerCase().includes(search)),
      );
    }

    if (args.minPrice !== undefined) {
      products = products.filter((p) => p.price >= (args.minPrice as number));
    }
    if (args.maxPrice !== undefined) {
      products = products.filter((p) => p.price <= (args.maxPrice as number));
    }

    // review aggregates
    const reviews = await ctx.db.query("reviews").collect();
    const approvedReviews = reviews.filter((r) => r.isApproved);
    const ratingMap = new Map<string, { sum: number; count: number }>();
    for (const r of approvedReviews) {
      const cur = ratingMap.get(r.productId) ?? { sum: 0, count: 0 };
      ratingMap.set(r.productId, { sum: cur.sum + r.rating, count: cur.count + 1 });
    }

    const sort = args.sort ?? "newest";
    const sorted = [...products].sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return a.price - b.price;
        case "price_desc":
          return b.price - a.price;
        case "discount":
          return (discountPercent(b) ?? 0) - (discountPercent(a) ?? 0);
        case "popular": {
          const ra = ratingMap.get(a._id)?.count ?? 0;
          const rb = ratingMap.get(b._id)?.count ?? 0;
          return rb - ra;
        }
        default:
          return b.createdAt - a.createdAt;
      }
    });

    const page = sorted.slice(offset, offset + limit);
    const items = await Promise.all(
      page.map(async (p) => {
        const thumb = await resolveThumb(ctx, p.thumbnail);
        const rating = ratingMap.get(p._id) ?? { sum: 0, count: 0 };
        return productPublicShape(
          p,
          thumb,
          { avg: rating.count ? rating.sum / rating.count : 0, count: rating.count },
          p.categoryId ? categoryName.get(p.categoryId) ?? "" : "",
        );
      }),
    );

    return {
      items,
      total: sorted.length,
      hasMore: offset + limit < sorted.length,
      categories: categories
        .filter((c) => c.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((c) => ({
          slug: c.slug,
          name: c.name,
          icon: c.icon ?? "",
          count: products.filter((p) => p.categoryId === c._id).length,
        })),
    };
  },
});

/** Public queries for landing page sections. */
export const featured = query({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db
      .query("products")
      .withIndex("by_published", (q) => q.eq("isPublished", true))
      .collect();
    const cats = new Map((await ctx.db.query("categories").collect()).map((c) => [c._id, c.name]));
    const list = products.filter((p) => p.featured).slice(0, 8);
    return Promise.all(
      list.map(async (p) => {
        const thumb = await resolveThumb(ctx, p.thumbnail);
        return productPublicShape(p, thumb, { avg: 0, count: 0 }, p.categoryId ? cats.get(p.categoryId) ?? "" : "");
      }),
    );
  },
});

export const bestSellers = query({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db
      .query("products")
      .withIndex("by_published", (q) => q.eq("isPublished", true))
      .collect();
    const cats = new Map((await ctx.db.query("categories").collect()).map((c) => [c._id, c.name]));
    const list = products.filter((p) => p.bestseller).slice(0, 8);
    return Promise.all(
      list.map(async (p) => {
        const thumb = await resolveThumb(ctx, p.thumbnail);
        return productPublicShape(p, thumb, { avg: 0, count: 0 }, p.categoryId ? cats.get(p.categoryId) ?? "" : "");
      }),
    );
  },
});

export const newArrivals = query({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db
      .query("products")
      .withIndex("by_published", (q) => q.eq("isPublished", true))
      .collect();
    const cats = new Map((await ctx.db.query("categories").collect()).map((c) => [c._id, c.name]));
    const list = [...products].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
    return Promise.all(
      list.map(async (p) => {
        const thumb = await resolveThumb(ctx, p.thumbnail);
        return productPublicShape(p, thumb, { avg: 0, count: 0 }, p.categoryId ? cats.get(p.categoryId) ?? "" : "");
      }),
    );
  },
});

/** Full product detail (public). */
export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const product = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!product || !product.isPublished) return null;

    const category = product.categoryId ? await ctx.db.get(product.categoryId) : null;
    if (category && !category.isActive) return null;

    const reviews = (await ctx.db.query("reviews").collect()).filter(
      (r) => r.productId === product._id && r.isApproved,
    );
    const avg = reviews.length
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0;

    const [thumb, gallery] = await Promise.all([
      resolveThumb(ctx, product.thumbnail),
      Promise.all(
        (product.gallery ?? []).map(async (g) => {
          if (g.storageId) return (await ctx.storage.getUrl(g.storageId)) ?? g.url ?? "";
          return g.url ?? "";
        }),
      ),
    ]);

    return {
      ...productPublicShape(product, thumb, { avg, count: reviews.length }, category?.name ?? ""),
      description: product.description ?? "",
      tags: product.tags ?? [],
      gallery: gallery.filter(Boolean),
      files: product.files ?? [],
      features: product.features ?? [],
      whatsIncluded: product.whatsIncluded ?? [],
      license: product.license ?? "",
      requirements: product.requirements ?? "",
      demoUrl: product.demoUrl ?? "",
      format: product.format ?? "",
      fileSize: product.fileSize ?? "",
      purchaseOnce: product.purchaseOnce ?? true,
      downloadLimit: product.downloadLimit ?? null,
      reviews: reviews.map((r) => ({
        _id: r._id,
        name: r.name,
        rating: r.rating,
        comment: r.comment ?? "",
        createdAt: r.createdAt,
      })),
    };
  },
});

/** Related products from the same category. */
export const related = query({
  args: { productId: v.id("products"), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 4, 8);
    const product = await ctx.db.get(args.productId);
    if (!product) return [];
    const products = await ctx.db
      .query("products")
      .withIndex("by_published", (q) => q.eq("isPublished", true))
      .collect();
    const sameCat = products.filter(
      (p) => p.categoryId === product.categoryId && p._id !== product._id,
    );
    const others = products.filter(
      (p) => p.categoryId !== product.categoryId && p._id !== product._id,
    );
    const cats = new Map((await ctx.db.query("categories").collect()).map((c) => [c._id, c.name]));
    const list = [...sameCat, ...others].slice(0, limit);
    return Promise.all(
      list.map(async (p) => {
        const thumb = await resolveThumb(ctx, p.thumbnail);
        return productPublicShape(p, thumb, { avg: 0, count: 0 }, p.categoryId ? cats.get(p.categoryId) ?? "" : "");
      }),
    );
  },
});

/** Admin: all products (published or not). */
export const listAdmin = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    let products = await ctx.db.query("products").collect();
    const cats = new Map((await ctx.db.query("categories").collect()).map((c) => [c._id, c.name]));
    const search = args.search?.trim().toLowerCase();
    if (search) {
      products = products.filter((p) => p.name.toLowerCase().includes(search));
    }
    products.sort((a, b) => b.createdAt - a.createdAt);
    return Promise.all(
      products.map(async (p) => {
        const thumb = await resolveThumb(ctx, p.thumbnail);
        return {
          ...p,
          thumbnailUrl: thumb,
          categoryName: p.categoryId ? cats.get(p.categoryId) ?? "" : "",
        };
      }),
    );
  },
});

/** Admin: single product with resolved media. */
export const getAdmin = query({
  args: { id: v.id("products") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const p = await ctx.db.get(args.id);
    if (!p) return null;
    const [thumb, gallery] = await Promise.all([
      resolveThumb(ctx, p.thumbnail),
      Promise.all(
        (p.gallery ?? []).map(async (g) => {
          if (g.storageId) return { storageId: g.storageId, url: (await ctx.storage.getUrl(g.storageId)) ?? "" };
          return { storageId: undefined, url: g.url ?? "" };
        }),
      ),
    ]);
    return { ...p, thumbnailUrl: thumb, gallery };
  },
});

function cleanInput(args: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(productInput)) {
    if (args[key] === undefined) continue;
    if (args[key] === null) {
      // null clears an optional field (patch with undefined removes it)
      out[key] = undefined;
      continue;
    }
    out[key] = args[key];
  }
  return out;
}

export const create = mutation({
  args: v.object({ ...productInput, name: v.string(), price: v.number() }),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const name = args.name.trim();
    if (!name) throw new Error("Product name is required.");
    if (args.price <= 0) throw new Error("Price must be greater than 0.");
    let slug = slugify(name);
    const existing = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (existing) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }
    const now = Date.now();
    const id = await ctx.db.insert(
      "products",
      {
        ...cleanInput(args),
        name,
        price: args.price,
        slug,
        featured: args.featured ?? false,
        bestseller: args.bestseller ?? false,
        isPublished: args.isPublished ?? false,
        createdAt: now,
      } as unknown as Parameters<typeof ctx.db.insert<"products">>[1],
    );
    return { ok: true, id };
  },
});

export const update = mutation({
  args: v.object({ id: v.id("products"), ...productInput }),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { id, ...input } = args;
    const product = await ctx.db.get(id);
    if (!product) throw new Error("Product not found.");
    const patch = cleanInput(input);
    if (typeof patch.name === "string" && patch.name.trim()) {
      patch.name = patch.name.trim();
    }
    await ctx.db.patch(id, patch as never);
    return { ok: true };
  },
});

export const remove = mutation({
  args: { id: v.id("products") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const product = await ctx.db.get(args.id);
    if (!product) throw new Error("Product not found.");
    // delete files from storage
    for (const f of product.files ?? []) {
      await ctx.storage.delete(f.storageId as Id<"_storage">).catch(() => {});
    }
    if (product.thumbnail?.storageId) {
      await ctx.storage.delete(product.thumbnail.storageId as Id<"_storage">).catch(() => {});
    }
    for (const g of product.gallery ?? []) {
      if (g.storageId) {
        await ctx.storage.delete(g.storageId as Id<"_storage">).catch(() => {});
      }
    }
    await ctx.db.delete(args.id);
    return { ok: true };
  },
});
