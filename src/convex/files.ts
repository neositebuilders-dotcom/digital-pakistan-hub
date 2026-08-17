import { v } from "convex/values";
import { mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireUser, requireAdmin } from "./helpers";

/** Returns an upload URL for client-side file uploads (images, product files, screenshots). */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Admin-only: delete a stored file (product file/image, screenshot, etc). */
export const deleteFile = mutation({
  args: { storageId: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.storage.delete(args.storageId as Id<"_storage">);
    return { ok: true };
  },
});
