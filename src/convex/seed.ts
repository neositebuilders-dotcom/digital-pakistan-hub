import { v } from "convex/values";
import { action, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";

export const SEED_VERSION = "5";

const LOCK_KEY = "seedLock";
const LOCK_TIMEOUT_MS = 5 * 60_000;

// ---- Offline product covers -------------------------------------------------
// Generated as inline SVG data URIs so the store always has real imagery,
// even in environments with no access to external image hosts (e.g. picsum).

const COVER_PALETTES: [string, string][] = [
  ["#0f766e", "#022c22"], // teal-700 → teal-950
  ["#047857", "#022c22"], // emerald-700 → emerald-950
  ["#0e7490", "#083344"], // cyan-700 → cyan-950
  ["#b45309", "#451a03"], // amber-700 → amber-950
  ["#7c3aed", "#2e1065"], // violet-600 → violet-950
  ["#be185d", "#500724"], // pink-700 → pink-950
  ["#475569", "#0f172a"], // slate-600 → slate-900
  ["#a16207", "#422006"], // yellow-700 → yellow-950
];

function coverSvg(productName: string, index: number): string {
  const [c1, c2] = COVER_PALETTES[index % COVER_PALETTES.length]!;
  const initial = (productName.replace(/[^A-Za-z0-9 ]/g, "").trim().charAt(0) || "H").toUpperCase();
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">` +
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>` +
    `</linearGradient></defs>` +
    `<rect width="800" height="600" fill="url(#bg)"/>` +
    `<circle cx="690" cy="80" r="190" fill="#ffffff" opacity="0.07"/>` +
    `<circle cx="70" cy="550" r="230" fill="#ffffff" opacity="0.05"/>` +
    `<circle cx="400" cy="300" r="250" fill="none" stroke="#ffffff" stroke-opacity="0.09" stroke-width="2"/>` +
    `<rect x="225" y="135" width="350" height="330" rx="26" fill="#ffffff" opacity="0.14"/>` +
    `<rect x="245" y="155" width="310" height="290" rx="18" fill="#ffffff" opacity="0.97"/>` +
    `<text x="400" y="330" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="150" font-weight="700" fill="${c2}">${initial}</text>` +
    `<text x="400" y="408" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" letter-spacing="10" fill="${c1}">HABITZY</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Internal helpers (no auth — used by the seeding action)

export const checkSeeded = internalQuery({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "general"))
      .first();
    const products = await ctx.db.query("products").take(1);
    const version =
      settings && typeof settings.value === "object" && settings.value !== null
        ? (settings.value as Record<string, unknown>).seedVersion
        : undefined;
    const seeded = products.length > 0 && version === SEED_VERSION;
    return { seeded };
  },
});

/** Try to claim the seeding lock. Returns false if another seed is running. */
export const acquireLock = internalMutation({
  args: { owner: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", LOCK_KEY))
      .first();
    if (existing) {
      const value = existing.value as { at?: number } | null;
      const at = typeof value?.at === "number" ? value.at : 0;
      if (Date.now() - at < LOCK_TIMEOUT_MS) return false;
      await ctx.db.patch(existing._id, { value: { owner: args.owner, at: Date.now() } });
      return true;
    }
    await ctx.db.insert("settings", {
      key: LOCK_KEY,
      value: { owner: args.owner, at: Date.now() },
    });
    return true;
  },
});

export const releaseLock = internalMutation({
  args: { owner: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", LOCK_KEY))
      .first();
    if (existing) {
      const value = existing.value as { owner?: string } | null;
      if (!value || value.owner === args.owner) {
        await ctx.db.delete(existing._id);
      }
    }
  },
});

/** Clear all store data (products, their files, categories, coupons). */
export const clearStore = internalMutation({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db.query("products").collect();
    for (const p of products) {
      for (const f of p.files ?? []) {
        await ctx.storage.delete(f.storageId as never).catch(() => {});
      }
      if (p.thumbnail?.storageId) {
        await ctx.storage.delete(p.thumbnail.storageId as never).catch(() => {});
      }
      for (const g of p.gallery ?? []) {
        if (g.storageId) {
          await ctx.storage.delete(g.storageId as never).catch(() => {});
        }
      }
      await ctx.db.delete(p._id);
    }
    const categories = await ctx.db.query("categories").collect();
    for (const c of categories) await ctx.db.delete(c._id);
    const coupons = await ctx.db.query("coupons").collect();
    for (const c of coupons) await ctx.db.delete(c._id);
    const settings = await ctx.db.query("settings").collect();
    for (const s of settings) {
      // Never delete the seeding lock while a run holds it — that would let a
      // concurrent seeder interleave and duplicate data.
      if (s.key === LOCK_KEY) continue;
      await ctx.db.delete(s._id);
    }
  },
});

export const createCategory = internalMutation({
  args: {
    name: v.string(),
    slug: v.string(),
    description: v.string(),
    icon: v.string(),
    sortOrder: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("categories", {
      name: args.name,
      slug: args.slug,
      description: args.description,
      icon: args.icon,
      isActive: true,
      sortOrder: args.sortOrder,
    });
  },
});

export const insertProduct = internalMutation({
  args: {
    categoryId: v.optional(v.id("categories")),
    name: v.string(),
    slug: v.string(),
    shortDescription: v.string(),
    description: v.string(),
    price: v.number(),
    salePrice: v.optional(v.number()),
    tags: v.array(v.string()),
    featured: v.boolean(),
    bestseller: v.boolean(),
    thumbnailUrl: v.string(),
    files: v.array(
      v.object({ name: v.string(), storageId: v.string(), size: v.number(), format: v.string() }),
    ),
    format: v.string(),
    fileSize: v.string(),
    features: v.array(v.string()),
    whatsIncluded: v.array(v.string()),
    license: v.string(),
    requirements: v.string(),
    downloadLimit: v.optional(v.number()),
    createdAt: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("products", {
      categoryId: args.categoryId,
      name: args.name,
      slug: args.slug,
      shortDescription: args.shortDescription,
      description: args.description,
      price: args.price,
      salePrice: args.salePrice,
      currency: "PKR",
      tags: args.tags,
      featured: args.featured,
      bestseller: args.bestseller,
      isPublished: true,
      thumbnail: { url: args.thumbnailUrl },
      files: args.files,
      format: args.format,
      fileSize: args.fileSize,
      features: args.features,
      whatsIncluded: args.whatsIncluded,
      license: args.license,
      requirements: args.requirements,
      purchaseOnce: true,
      downloadLimit: args.downloadLimit,
      createdAt: args.createdAt,
    });
  },
});

export const insertCoupon = internalMutation({
  args: {
    code: v.string(),
    type: v.union(v.literal("percent"), v.literal("fixed")),
    value: v.number(),
    minOrderAmount: v.optional(v.number()),
    maxUses: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("coupons", {
      code: args.code,
      type: args.type,
      value: args.value,
      minOrderAmount: args.minOrderAmount,
      maxUses: args.maxUses,
      usedCount: 0,
      isActive: true,
      createdAt: Date.now(),
    });
  },
});

export const writeDefaults = internalMutation({
  args: {
    general: v.any(),
    payments: v.any(),
    email: v.any(),
    store: v.any(),
  },
  handler: async (ctx, args) => {
    const entries: { key: string; value: unknown }[] = [
      { key: "general", value: args.general },
      { key: "payments", value: args.payments },
      { key: "email", value: args.email },
      { key: "store", value: args.store },
    ];
    for (const entry of entries) {
      const existing = await ctx.db
        .query("settings")
        .withIndex("by_key", (q) => q.eq("key", entry.key))
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, { value: entry.value });
      } else {
        await ctx.db.insert("settings", { key: entry.key, value: entry.value });
      }
    }
  },
});

// ---- The seeding action ---------------------------------------------------

interface SeedFile {
  name: string;
  storageId: string;
  size: number;
  format: string;
}

function sampleFileContent(productName: string, fileName: string): string {
  return [
    `${productName}`,
    `==========================================`,
    ``,
    `This is a sample file (${fileName}) created when the store was set up.`,
    `It exists so the full purchase → verify → download flow can be tested end-to-end.`,
    ``,
    `To sell your real product:`,
    `1. Open Admin → Products → Edit this product`,
    `2. Replace this file with your actual digital file`,
    `3. Update the price, description and images`,
    ``,
    `Thank you for shopping at Habitzy.`,
  ].join("\n");
}

export const seedStore = action({
  args: {},
  handler: async (ctx) => {
    const { seeded } = await ctx.runQuery(internal.seed.checkSeeded);
    if (seeded) {
      return { ok: true, seeded: false };
    }

    // Claim a lock so concurrent seed runs (frontend bootstrap + CLI) can't
    // interleave and duplicate data.
    const owner = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const locked = await ctx.runMutation(internal.seed.acquireLock, { owner });
    if (!locked) {
      return { ok: true, seeded: false, busy: true };
    }
    try {
      // Another run may have finished while we waited for the lock.
      const recheck = await ctx.runQuery(internal.seed.checkSeeded);
      if (recheck.seeded) {
        return { ok: true, seeded: false };
      }

      // Reset any older demo data before seeding the current version.
      await ctx.runMutation(internal.seed.clearStore);

    // Categories
    const cats: { name: string; slug: string; description: string; icon: string }[] = [
      { name: "Habit Trackers", slug: "habit-trackers", description: "Daily, weekly and yearly trackers for building routines that actually stick.", icon: "RefreshCw" },
      { name: "Planners & Journals", slug: "planners-journals", description: "Digital planners, journals and printable pages to organise your day.", icon: "Notebook" },
      { name: "Notion Templates", slug: "notion-templates", description: "Ready-to-duplicate Notion workspaces for goals, habits and life admin.", icon: "Layout" },
      { name: "Ebooks & Guides", slug: "ebooks-guides", description: "Practical guides on habits, focus and getting more done.", icon: "BookOpen" },
      { name: "Courses", slug: "courses", description: "Step-by-step video courses to level up your routines.", icon: "PlayCircle" },
      { name: "Printables", slug: "printables", description: "Print-ready sheets: trackers, checklists and worksheets.", icon: "FileText" },
      { name: "Wellness & Self-Care", slug: "wellness-self-care", description: "Mood trackers, journaling prompts and self-care routines.", icon: "Heart" },
      { name: "Productivity Tools", slug: "productivity-tools", description: "Time-blocking, task management and deep-work systems.", icon: "Zap" },
      { name: "Social Media Templates", slug: "social-templates", description: "Canva templates for wellness and productivity brands.", icon: "Palette" },
      { name: "Other Digital Products", slug: "other-digital-products", description: "Everything else that helps you build better habits.", icon: "Package" },
    ];

    const catIds: Record<string, string> = {};
    for (let i = 0; i < cats.length; i++) {
      catIds[cats[i]!.slug] = await ctx.runMutation(internal.seed.createCategory, {
        ...cats[i]!,
        sortOrder: i + 1,
      });
    }

    const now = Date.now();
    const oneHour = 3600_000;

    interface SeedProduct {
      name: string;
      category: string;
      price: number;
      salePrice?: number;
      shortDescription: string;
      description: string;
      tags: string[];
      featured: boolean;
      bestseller: boolean;
      format: string;
      fileNames: string[];
      features: string[];
      whatsIncluded: string[];
      downloadLimit?: number;
      createdAgoHours: number;
    }

    const products: SeedProduct[] = [
      {
        name: "12-Month Habit Tracker (Notion + Excel)",
        category: "habit-trackers",
        price: 999,
        salePrice: 699,
        shortDescription: "Track up to 12 habits with streaks, monthly stats and phone-friendly views.",
        description:
          "Stop starting over every Monday. This tracker gives you everything you need to build habits that last — daily check-ins, weekly reviews, streak counting and clear monthly statistics.\n\nComes as a ready-to-duplicate Notion workspace plus an Excel version, so it works on your phone, laptop or printed out. Made for people who want small, consistent wins.",
        tags: ["habits", "tracker", "notion", "routines"],
        featured: true,
        bestseller: true,
        format: "NOTION / XLSX",
        fileNames: ["Notion-Habit-Tracker.notion", "Habit-Tracker.xlsx", "Setup-Guide.pdf"],
        features: [
          "Track up to 12 habits at once",
          "Automatic streaks & monthly stats",
          "Works on phone, tablet and laptop",
          "Free updates forever",
        ],
        whatsIncluded: ["Notion workspace template", "Excel tracker", "Setup guide"],
        downloadLimit: 5,
        createdAgoHours: 400,
      },
      {
        name: "The Habit Blueprint — Ebook for Busy Pakistanis",
        category: "ebooks-guides",
        price: 799,
        salePrice: 549,
        shortDescription: "A practical 120-page guide to building routines that survive real life.",
        description:
          "Most habit advice assumes you have unlimited willpower and time. This ebook is written for people with jobs, studies, family and power outages.\n\nYou'll learn the 2-minute start, how to stack habits onto things you already do, how to track without obsessing, and how to bounce back after a bad week. Includes journaling prompts and a 30-day action plan.",
        tags: ["ebook", "habits", "self-improvement", "productivity"],
        featured: true,
        bestseller: true,
        format: "PDF",
        fileNames: ["The-Habit-Blueprint.pdf"],
        features: ["120+ pages", "30-day action plan", "Real-life strategies", "Read on any device"],
        whatsIncluded: ["Full ebook (PDF)", "30-day action plan", "Journaling prompts"],
        downloadLimit: 5,
        createdAgoHours: 900,
      },
      {
        name: "Daily Planner & Journal Bundle (Printable A4)",
        category: "printables",
        price: 649,
        salePrice: 449,
        shortDescription: "An undated planner, weekly review and gratitude journal — print at home.",
        description:
          "A calm, minimal planning system you can print at home and start using today. The bundle includes a daily planner page, a weekly review sheet and a guided gratitude journal.\n\nEverything is undated, so you can start on any day of the year. Print one week at a time or bind the whole set — it's your system now.",
        tags: ["planner", "journal", "printable", "printables"],
        featured: true,
        bestseller: false,
        format: "PDF",
        fileNames: ["Daily-Planner-A4.pdf", "Weekly-Review.pdf", "Gratitude-Journal.pdf"],
        features: ["Undated — start any day", "Print at home (A4)", "Minimal, distraction-free design", "12 months of pages"],
        whatsIncluded: ["Daily planner pages", "Weekly review sheet", "Gratitude journal"],
        downloadLimit: 5,
        createdAgoHours: 250,
      },
      {
        name: "Notion Starter Kit for Students",
        category: "notion-templates",
        price: 699,
        salePrice: 499,
        shortDescription: "Class tracker, exam countdown and habit dashboard in one Notion workspace.",
        description:
          "Keep your studies, assignments and habits in one place. This Notion starter kit includes a class and assignment tracker, an exam countdown, a simple grade calculator and a habit dashboard — all pre-built and ready to duplicate in one click.",
        tags: ["notion", "student", "study", "productivity"],
        featured: false,
        bestseller: true,
        format: "NOTION",
        fileNames: ["Notion-Student-Kit.notion", "Setup-Guide.pdf"],
        features: ["Duplicate in one click", "Assignment & exam trackers", "Habit dashboard included", "Beginner friendly"],
        whatsIncluded: ["Notion workspace", "Setup guide", "Video walkthrough link"],
        downloadLimit: 5,
        createdAgoHours: 120,
      },
      {
        name: "Ramadan Habit Tracker & Prayer Planner",
        category: "habit-trackers",
        price: 549,
        salePrice: 399,
        shortDescription: "A beautiful tracker for salah, Quran goals and daily adhkar — in English & Urdu.",
        description:
          "Make this Ramadan your most organised one yet. This tracker helps you follow through on your salah, Quran and adhkar goals day by day, with space for daily reflections.\n\nBilingual (English & Urdu), beautifully designed, and available as both a printable PDF and an Excel planner.",
        tags: ["ramadan", "salah", "quran", "planner"],
        featured: false,
        bestseller: true,
        format: "PDF / XLSX",
        fileNames: ["Ramadan-Tracker.pdf", "Ramadan-Planner.xlsx"],
        features: ["Salah & Quran goal trackers", "Daily adhkar checklist", "English & Urdu", "Printable or digital"],
        whatsIncluded: ["Printable tracker (PDF)", "Excel planner", "Daily reflection pages"],
        downloadLimit: 5,
        createdAgoHours: 60,
      },
      {
        name: "Deep Work Time-Blocking System (Excel)",
        category: "productivity-tools",
        price: 799,
        salePrice: 599,
        shortDescription: "Plan your day in 90-minute focus blocks and actually finish what matters.",
        description:
          "A complete time-blocking system for people drowning in tasks. Plan your week in 90-minute deep-work blocks, batch your admin, and review what actually moved the needle — all with automatic focus-time stats.",
        tags: ["time blocking", "focus", "productivity", "excel"],
        featured: true,
        bestseller: false,
        format: "XLSX / PDF",
        fileNames: ["Time-Block-Template.xlsx", "Focus-Schedule.pdf"],
        features: ["90-minute focus blocks", "Automatic focus-time stats", "Weekly review built in", "Works in Excel & Google Sheets"],
        whatsIncluded: ["Time-block template", "Focus schedule guide", "Weekly review sheet"],
        downloadLimit: 5,
        createdAgoHours: 30,
      },
      {
        name: "Morning Routine Reset — 5-Day Mini Course",
        category: "courses",
        price: 1499,
        salePrice: 999,
        shortDescription: "Five short lessons and a worksheet to build a morning routine you keep.",
        description:
          "Not another 5 a.m. routine. This mini course helps you design a morning that fits your life — five short video lessons, a fillable routine worksheet, and simple audio cues to follow along.\n\nBy day five you'll have a routine you've actually kept for a week, which is more than most people manage in a year.",
        tags: ["course", "morning routine", "habits", "self-improvement"],
        featured: false,
        bestseller: false,
        format: "MP4 + PDF",
        fileNames: ["Course-Outline.pdf", "Morning-Routine-Worksheet.pdf", "Routine-Checklist.pdf"],
        features: ["5 short video lessons", "Fillable worksheet", "Audio routine cues", "Lifetime access"],
        whatsIncluded: ["Video lessons", "Routine worksheet", "Daily checklist"],
        downloadLimit: 3,
        createdAgoHours: 700,
      },
      {
        name: "Mood & Journaling Prompts Pack (365 Days)",
        category: "wellness-self-care",
        price: 499,
        salePrice: 349,
        shortDescription: "A year of journaling prompts plus a simple mood tracker.",
        description:
          "One thoughtful prompt for every day of the year, plus a minimal mood tracker to spot your patterns over time.\n\nPrompts are short, varied and judgement-free — some are practical, some are playful, and a few will genuinely surprise you. Perfect for winding down at night.",
        tags: ["journaling", "mood tracker", "self-care", "wellness"],
        featured: false,
        bestseller: false,
        format: "PDF / XLSX",
        fileNames: ["Journaling-Prompts.pdf", "Mood-Tracker.xlsx"],
        features: ["365 unique prompts", "Mood tracking with charts", "Printable or digital", "No experience needed"],
        whatsIncluded: ["Prompt pack (PDF)", "Mood tracker (Excel)"],
        downloadLimit: 5,
        createdAgoHours: 20,
      },
      {
        name: "Canva Templates for Wellness Brands (100+)",
        category: "social-templates",
        price: 1299,
        salePrice: 899,
        shortDescription: "100+ editable Canva templates for quote posts, habit tips and stories.",
        description:
          "Grow a wellness, fitness or productivity brand without hiring a designer. This pack includes 100+ fully editable Canva templates — quote posts, habit tips, carousels and stories — in one clean, consistent style.\n\nPlug in your brand colours and you're ready to post every day for months.",
        tags: ["canva", "wellness", "social media", "templates"],
        featured: false,
        bestseller: false,
        format: "CANVA",
        fileNames: ["Post-Templates.cv", "Story-Templates.cv", "Carousel-Templates.cv"],
        features: ["100+ editable templates", "Quote, tip & carousel styles", "Brand kit included", "Resize in one click"],
        whatsIncluded: ["60 post templates", "30 story templates", "20 carousel templates"],
        downloadLimit: 5,
        createdAgoHours: 15,
      },
      {
        name: "90-Day Goal Setting Workbook (Excel + PDF)",
        category: "productivity-tools",
        price: 599,
        salePrice: 449,
        shortDescription: "Turn a vague goal into a 90-day plan with weekly check-ins.",
        description:
          "Goals fail when they stay in your head. This workbook walks you through turning one big goal into a 90-day plan — milestones, weekly check-ins, obstacles and all — with an Excel tracker to keep your momentum visible.",
        tags: ["goals", "planning", "workbook", "productivity"],
        featured: false,
        bestseller: false,
        format: "PDF / XLSX",
        fileNames: ["90-Day-Goal-Workbook.pdf", "Goal-Tracker.xlsx"],
        features: ["90-day structured plan", "Weekly check-ins", "Obstacle & win log", "Excel + PDF included"],
        whatsIncluded: ["Workbook (PDF)", "Goal tracker (Excel)"],
        downloadLimit: 5,
        createdAgoHours: 10,
      },
    ];

    for (const p of products) {
      const files: SeedFile[] = [];
      for (const fileName of p.fileNames) {
        const content = sampleFileContent(p.name, fileName);
        const bytes = new TextEncoder().encode(content);
        const blob = new Blob([bytes]);
        const storageId = await ctx.storage.store(blob);
        files.push({
          name: fileName,
          storageId,
          size: blob.size,
          format: fileName.split(".").pop()?.toUpperCase() ?? "",
        });
      }
      const totalBytes = files.reduce((s, f) => s + f.size, 0);
      const fileSizeLabel =
        totalBytes > 1024 * 1024
          ? `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(totalBytes / 1024))} KB`;

      await ctx.runMutation(internal.seed.insertProduct, {
        categoryId: catIds[p.category] as never,
        name: p.name,
        slug: p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
        shortDescription: p.shortDescription,
        description: p.description,
        price: p.price,
        salePrice: p.salePrice,
        tags: p.tags,
        featured: p.featured,
        bestseller: p.bestseller,
        thumbnailUrl: coverSvg(p.name, products.indexOf(p)),
        files,
        format: p.format,
        fileSize: fileSizeLabel,
        features: p.features,
        whatsIncluded: p.whatsIncluded,
        license: "For personal and commercial use. Resale or redistribution of the files is not permitted.",
        requirements: "A device that can open the file formats listed above.",
        downloadLimit: p.downloadLimit,
        createdAt: now - p.createdAgoHours * oneHour,
      });
    }

    await ctx.runMutation(internal.seed.insertCoupon, {
      code: "WELCOME10",
      type: "percent",
      value: 10,
      minOrderAmount: 500,
      maxUses: 200,
    });

    await ctx.runMutation(internal.seed.writeDefaults, {
      general: {
        seedVersion: SEED_VERSION,
        siteName: "Habitzy",
        tagline: "Build better habits, one day at a time",
        description:
          "Habit trackers, planners, ebooks and courses made in Pakistan — pay with Bank Transfer, Easypaisa or JazzCash and download instantly after verification.",
        contactEmail: "hello@habitzy.pk",
        whatsapp: "923001234567",
        phone: "+92 300 1234567",
        logoUrl: "",
        socials: { facebook: "", instagram: "", tiktok: "", youtube: "" },
      },
      payments: {
        enabledMethods: ["bank", "easypaisa", "jazzcash"],
        bank: {
          bankName: "Meezan Bank",
          accountTitle: "Habitzy (Example)",
          accountNumber: "0101 0101 0101 0101",
          iban: "PK36 MEZN 0000 0001 0101 0101",
          branch: "Main Branch, Karachi",
          instructions: "Transfer the exact order amount and upload the bank receipt below.",
        },
        easypaisa: {
          accountName: "Habitzy (Example)",
          number: "0300 1234567",
          instructions: "Send the exact order amount to the number above, then upload the SMS receipt.",
        },
        jazzcash: {
          accountName: "Habitzy (Example)",
          number: "0300 1234567",
          instructions: "Send the exact order amount to the number above, then upload the SMS receipt.",
        },
      },
      email: {
        enabled: true,
        businessEmail: "",
        senderName: "Habitzy",
        notifyNewOrder: true,
        notifyNewPayment: true,
        notifyPaymentApproved: true,
        notifyPaymentRejected: true,
      },
      store: {
        currency: "PKR",
        currencyLabel: "Rs",
        defaultDownloadLimit: 5,
        orderInfo:
          "After payment, upload your payment screenshot with the Transaction ID. Your product downloads unlock once payment is verified (usually within a few hours).",
      },
    });

      return { ok: true, seeded: true };
    } finally {
      await ctx.runMutation(internal.seed.releaseLock, { owner });
    }
  },
});
