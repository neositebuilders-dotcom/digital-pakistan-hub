"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { vly } from "../lib/vly-integrations";

/**
 * Best-effort transactional email sender. Callers compose the message and
 * schedule it with ctx.scheduler.runAfter(0, internal.email.sendNotification, ...).
 * Never throws to the caller; failures are logged only.
 */
export const sendNotification = internalAction({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
    text: v.string(),
    senderName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    if (!process.env.VLY_INTEGRATION_KEY) {
      console.warn("[email] VLY_INTEGRATION_KEY not set; skipping email to", args.to);
      return;
    }
    try {
      const result = await vly.email.send({
        to: args.to,
        subject: args.subject,
        html: args.html,
        text: args.text,
      });
      if (!result.success) {
        console.warn("[email] send failed:", result.error);
      }
    } catch (error) {
      console.warn("[email] send error:", error);
    }
  },
});

/** Minimal HTML email shell. */
export function emailShell(title: string, bodyHtml: string, siteName: string): string {
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a;line-height:1.6">
    <div style="border-bottom:2px solid #0f766e;padding:20px 0;">
      <strong style="font-size:18px;">${siteName}</strong>
    </div>
    <div style="padding:24px 0;">
      <h2 style="margin:0 0 16px;font-size:20px;">${title}</h2>
      ${bodyHtml}
    </div>
    <div style="border-top:1px solid #eee;padding:16px 0;color:#777;font-size:12px;">
      You received this email because of activity on ${siteName}.<br/>
      Need help? Reply to this email or contact us on WhatsApp.
    </div>
  </div>`;
}
