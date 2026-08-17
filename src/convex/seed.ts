import { v } from "convex/values";
import { action, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";

// Internal helpers (no auth — used by the seeding action)

export const checkSeeded = internalQuery({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "general"))
      .first();
    const products = await ctx.db.query("products").take(1);
    return { hasSettings: !!settings, hasProducts: products.length > 0 };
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
    `Thank you for using your digital products store.`,
  ].join("\n");
}

export const seedStore = action({
  args: {},
  handler: async (ctx) => {
    const { hasSettings, hasProducts } = await ctx.runQuery(internal.seed.checkSeeded);
    if (hasSettings && hasProducts) {
      return { ok: true, seeded: false };
    }

    // Categories
    const cats: { name: string; slug: string; description: string; icon: string }[] = [
      { name: "Ebooks", slug: "ebooks", description: "In-depth guides and books on freelancing, business and skills.", icon: "BookOpen" },
      { name: "Templates", slug: "templates", description: "Ready-to-use documents, plans and spreadsheets.", icon: "FileText" },
      { name: "Graphics", slug: "graphics", description: "Social media graphics, Canva templates and visual packs.", icon: "Palette" },
      { name: "UI Kits", slug: "ui-kits", description: "Figma files, design systems and mobile UI kits.", icon: "Layout" },
      { name: "Business Resources", slug: "business-resources", description: "Tools and systems to run a business in Pakistan.", icon: "Briefcase" },
      { name: "Marketing Resources", slug: "marketing-resources", description: "Funnels, WhatsApp tools and growth playbooks.", icon: "Megaphone" },
      { name: "Courses", slug: "courses", description: "Step-by-step video courses you can start today.", icon: "PlayCircle" },
      { name: "Design Resources", slug: "design-resources", description: "Presets, brushes and assets for creators.", icon: "Sparkles" },
      { name: "Productivity", slug: "productivity", description: "Notion templates, planners and workflow systems.", icon: "Zap" },
      { name: "Other Digital Products", slug: "other-digital-products", description: "Everything else, from scripts to checklists.", icon: "Package" },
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
        name: "Premium Business Plan Template Pack",
        category: "templates",
        price: 1499,
        salePrice: 999,
        shortDescription: "A complete, investor-ready business plan kit with financial model and pitch deck outline.",
        description:
          "Stop staring at a blank page. This pack gives you a professionally structured business plan template, an auto-calculating financial model and a one-page pitch outline — all editable in Word and Excel.\n\nBuilt for Pakistani founders and freelancers who need to look professional fast. Fill in your details, adjust the numbers and export.",
        tags: ["business", "templates", "startup", "pakistan"],
        featured: true,
        bestseller: true,
        format: "DOCX / XLSX",
        fileNames: ["Business-Plan-Template.docx", "Financial-Model.xlsx", "Pitch-Outline.docx"],
        features: [
          "Investor-ready structure",
          "Auto-calculating financial model",
          "Editable in Word & Excel",
          "Free updates forever",
        ],
        whatsIncluded: ["Business plan template (10+ pages)", "Financial model with charts", "One-page pitch outline"],
        downloadLimit: 5,
        createdAgoHours: 400,
      },
      {
        name: "The Freelancer's Playbook (Ebook)",
        category: "ebooks",
        price: 999,
        salePrice: 699,
        shortDescription: "A practical guide to landing international clients and earning in dollars from Pakistan.",
        description:
          "A 120-page practical ebook covering how to find clients, write proposals that win, price your work, and get paid reliably as a Pakistani freelancer. Includes scripts, templates and real examples.",
        tags: ["ebook", "freelancing", "upwork", "fiverr"],
        featured: true,
        bestseller: true,
        format: "PDF",
        fileNames: ["The-Freelancers-Playbook.pdf"],
        features: ["120+ pages", "Copy-paste proposal scripts", "Pricing cheat-sheet", "Read on any device"],
        whatsIncluded: ["Full ebook (PDF)", "Proposal templates", "Rate calculator"],
        downloadLimit: 5,
        createdAgoHours: 900,
      },
      {
        name: "Social Media Graphics Mega Pack",
        category: "graphics",
        price: 1499,
        salePrice: 1199,
        shortDescription: "500+ editable Canva templates for posts, stories, reels covers and ads.",
        description:
          "Grow your brand without a designer. This mega pack includes 500+ fully editable Canva templates in a consistent, modern style — posts, stories, carousels, YouTube thumbnails and ad creatives.",
        tags: ["canva", "social media", "templates", "marketing"],
        featured: true,
        bestseller: false,
        format: "CANVA / PNG",
        fileNames: ["Instagram-Post-Templates.cv", "Story-Templates.cv", "Thumbnail-Templates.cv"],
        features: ["500+ editable templates", "Modern, consistent styles", "Brand kit included", "Resize in one click"],
        whatsIncluded: ["300 post templates", "150 story templates", "50 thumbnail templates"],
        downloadLimit: 5,
        createdAgoHours: 250,
      },
      {
        name: "Fintech Mobile App UI Kit",
        category: "ui-kits",
        price: 2499,
        salePrice: 1799,
        shortDescription: "120+ screens and components for a wallet / fintech app in Figma.",
        description:
          "A complete Figma UI kit for building a modern fintech or wallet app. Includes 120+ screens, a full component library, auto-layout, light & dark themes and handoff-ready documentation.",
        tags: ["figma", "ui kit", "fintech", "mobile app"],
        featured: false,
        bestseller: true,
        format: "FIGMA",
        fileNames: ["Fintech-UI-Kit.fig", "Component-Library.fig", "README.txt"],
        features: ["120+ screens", "Auto-layout components", "Light & dark themes", "Handoff ready"],
        whatsIncluded: ["Figma source file", "Component library", "Style guide"],
        downloadLimit: 3,
        createdAgoHours: 120,
      },
      {
        name: "Notion Starter Kit for Creators",
        category: "productivity",
        price: 799,
        salePrice: 599,
        shortDescription: "Dashboard, content calendar, finance tracker and client CRM — all in Notion.",
        description:
          "Run your entire creator business from one Notion workspace. Includes a command center dashboard, content calendar, simple finance tracker, client CRM and a project template you can duplicate instantly.",
        tags: ["notion", "productivity", "content creator", "crm"],
        featured: false,
        bestseller: false,
        format: "NOTION",
        fileNames: ["Notion-Starter-Kit.notion", "Setup-Guide.pdf"],
        features: ["Duplicate in one click", "Pre-built dashboard", "Client CRM included", "Beginner friendly"],
        whatsIncluded: ["Workspace template", "Setup guide", "Video walkthrough link"],
        downloadLimit: 5,
        createdAgoHours: 48,
      },
      {
        name: "WhatsApp Marketing Toolkit",
        category: "marketing-resources",
        price: 899,
        salePrice: 649,
        shortDescription: "Broadcast scripts, auto-reply flows and a 30-day growth plan for WhatsApp.",
        description:
          "The complete toolkit to market your business on WhatsApp in Pakistan: broadcast message scripts, auto-reply sequences, order-confirmation templates and a 30-day growth plan.",
        tags: ["whatsapp", "marketing", "scripts", "pakistan"],
        featured: false,
        bestseller: true,
        format: "DOCX / PDF",
        fileNames: ["Broadcast-Scripts.docx", "Auto-Reply-Flows.docx", "30-Day-Growth-Plan.pdf"],
        features: ["50+ copy-paste scripts", "Auto-reply templates", "30-day growth plan", "Made for Pakistan"],
        whatsIncluded: ["Broadcast scripts", "Auto-reply flows", "Growth plan"],
        downloadLimit: 5,
        createdAgoHours: 30,
      },
      {
        name: "Dropshipping Masterclass (Course)",
        category: "courses",
        price: 3999,
        salePrice: 2499,
        shortDescription: "A complete video course: product research, store setup and paid ads on a budget.",
        description:
          "A practical, no-fluff video course on building a dropshipping store from Pakistan — finding winning products, setting up your store, and running ads without burning your savings. Includes worksheets.",
        tags: ["course", "dropshipping", "ecommerce", "ads"],
        featured: true,
        bestseller: false,
        format: "MP4 + PDF",
        fileNames: ["Course-Outline.pdf", "Product-Research-Worksheet.xlsx", "Ad-Budget-Calculator.xlsx"],
        features: ["6+ hours of video", "Worksheets included", "Budget-friendly ad strategy", "Lifetime access"],
        whatsIncluded: ["Video lessons", "Worksheets", "Resource list"],
        downloadLimit: 3,
        createdAgoHours: 700,
      },
      {
        name: "Moody Lightroom Presets Pack",
        category: "design-resources",
        price: 599,
        salePrice: 399,
        shortDescription: "20 cinematic Lightroom presets for mobile & desktop.",
        description:
          "Transform your photos with 20 hand-tuned cinematic presets. Works with Lightroom Mobile and Desktop, includes before/after examples and a quick install guide.",
        tags: ["lightroom", "presets", "photography", "editing"],
        featured: false,
        bestseller: false,
        format: "DNG / XMP",
        fileNames: ["Moody-Presets-Pack.xmp", "Install-Guide.pdf"],
        features: ["20 presets", "Mobile + desktop", "Before/after examples", "Free updates"],
        whatsIncluded: ["20 preset files", "Install guide", "Bonus: grain overlays"],
        downloadLimit: 5,
        createdAgoHours: 20,
      },
      {
        name: "Invoice & Expense Tracker (Excel)",
        category: "business-resources",
        price: 499,
        salePrice: 349,
        shortDescription: "A simple, auto-calculating invoice system built for Pakistani freelancers.",
        description:
          "Send professional invoices and track expenses without complicated software. Auto-calculates totals, GST note, exchange-rate notes and monthly profit summaries. Works in Excel and Google Sheets.",
        tags: ["excel", "invoice", "accounting", "freelancer"],
        featured: false,
        bestseller: false,
        format: "XLSX",
        fileNames: ["Invoice-Tracker.xlsx", "User-Guide.pdf"],
        features: ["Auto calculations", "Monthly summaries", "Google Sheets ready", "Simple to use"],
        whatsIncluded: ["Invoice tracker", "Expense sheet", "User guide"],
        downloadLimit: 5,
        createdAgoHours: 15,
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
        thumbnailUrl: `https://picsum.photos/seed/${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}/800/600`,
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
        siteName: "DigiStore PK",
        tagline: "Premium digital products, delivered instantly",
        description:
          "High-quality ebooks, templates, courses and design resources made in Pakistan — pay with Bank Transfer, Easypaisa or JazzCash and download instantly after verification.",
        contactEmail: "hello@digistore.pk",
        whatsapp: "923001234567",
        phone: "+92 300 1234567",
        logoUrl: "",
        socials: { facebook: "", instagram: "", tiktok: "", youtube: "" },
      },
      payments: {
        enabledMethods: ["bank", "easypaisa", "jazzcash"],
        bank: {
          bankName: "Meezan Bank",
          accountTitle: "DigiStore PK (Example)",
          accountNumber: "0101 0101 0101 0101",
          iban: "PK36 MEZN 0000 0001 0101 0101",
          branch: "Main Branch, Karachi",
          instructions: "Transfer the exact order amount and upload the bank receipt below.",
        },
        easypaisa: {
          accountName: "DigiStore PK (Example)",
          number: "0300 1234567",
          instructions: "Send the exact order amount to the number above, then upload the SMS receipt.",
        },
        jazzcash: {
          accountName: "DigiStore PK (Example)",
          number: "0300 1234567",
          instructions: "Send the exact order amount to the number above, then upload the SMS receipt.",
        },
      },
      email: {
        enabled: true,
        businessEmail: "",
        senderName: "DigiStore PK",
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
  },
});
