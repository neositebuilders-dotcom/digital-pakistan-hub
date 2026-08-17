import { internal } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { getSetting, str, bool } from "./helpers";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function money(n: number): string {
  return `Rs ${n.toLocaleString()}`;
}

export function orderSummaryHtml(order: Doc<"orders">): string {
  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;">${esc(i.name)} × ${i.quantity}</td>` +
        `<td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${money(i.price * i.quantity)}</td></tr>`,
    )
    .join("");
  return `
    <p>Order <strong>${esc(order.orderNumber)}</strong></p>
    <table style="width:100%;border-collapse:collapse;">
      ${rows}
      <tr><td style="padding:8px 0;">Subtotal</td><td style="text-align:right;">${money(order.subtotal)}</td></tr>
      ${order.discount > 0 ? `<tr><td style="padding:8px 0;">Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}</td><td style="text-align:right;">− ${money(order.discount)}</td></tr>` : ""}
      <tr><td style="padding:8px 0;font-weight:bold;">Total</td><td style="text-align:right;font-weight:bold;">${money(order.total)}</td></tr>
    </table>`;
}

/**
 * Schedule a transactional email. Reads email settings for the sender name and
 * the business email (used as the from address where supported).
 */
export async function sendOrderEmail(
  ctx: MutationCtx,
  to: string,
  subject: string,
  html: string,
  text: string,
): Promise<void> {
  const email = (await getSetting(ctx, "email")) ?? {};
  const general = (await getSetting(ctx, "general")) ?? {};
  if (!bool(email.enabled, true)) return;
  const senderName = str(email.senderName) ?? str(general.siteName) ?? "Store";
  await ctx.scheduler.runAfter(0, internal.email.sendNotification, {
    to,
    subject,
    html,
    text,
    senderName,
  });
}

/** Notify the business email about an event (order, payment, etc). */
export async function notifyBusiness(
  ctx: MutationCtx,
  subject: string,
  bodyHtml: string,
): Promise<void> {
  const email = (await getSetting(ctx, "email")) ?? {};
  const general = (await getSetting(ctx, "general")) ?? {};
  if (!bool(email.enabled, true)) return;
  const businessEmail = str(email.businessEmail);
  if (!businessEmail) return;
  const siteName = str(general.siteName) ?? "Store";
  const senderName = str(email.senderName) ?? siteName;
  await ctx.scheduler.runAfter(0, internal.email.sendNotification, {
    to: businessEmail,
    subject,
    html: bodyHtml,
    text: bodyHtml.replace(/<[^>]+>/g, " "),
    senderName,
  });
}

function emailShell(title: string, bodyHtml: string, siteName: string): string {
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a;line-height:1.6">
    <div style="border-bottom:2px solid #0f766e;padding:20px 0;">
      <strong style="font-size:18px;">${esc(siteName)}</strong>
    </div>
    <div style="padding:24px 0;">
      <h2 style="margin:0 0 16px;font-size:20px;">${esc(title)}</h2>
      ${bodyHtml}
    </div>
    <div style="border-top:1px solid #eee;padding:16px 0;color:#777;font-size:12px;">
      You received this email because of activity on ${esc(siteName)}.<br/>
      Need help? Reply to this email or contact us on WhatsApp.
    </div>
  </div>`;
}

export { emailShell };
