import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/store/StatusBadge";
import { useAuth } from "@/hooks/use-auth";
import { formatDateTime, formatPKR } from "@/lib/format";
import { useStore } from "@/lib/store-context";
import { readableFileError, uploadFile } from "@/lib/upload";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock3,
  FileText,
  Landmark,
  Loader2,
  MessageCircle,
  Smartphone,
  Upload,
  XCircle,
} from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const METHOD_META: Record<string, { label: string; icon: typeof Landmark; hint: string }> = {
  bank: { label: "Bank Transfer", icon: Landmark, hint: "Any bank account in Pakistan" },
  easypaisa: { label: "Easypaisa", icon: Smartphone, hint: "Mobile account transfer" },
  jazzcash: { label: "JazzCash", icon: Smartphone, hint: "Mobile account transfer" },
};

function DetailRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-4 border-b border-dashed py-2 last:border-0">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="text-right text-[13px] font-semibold">{value}</span>
    </div>
  );
}

export default function OrderStatus() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { whatsappLink } = useStore();

  const order = useQuery(api.orders.getMyOrder, orderId ? { orderId: orderId as never } : "skip");
  const paymentInfo = useQuery(api.orders.paymentInfo, orderId ? { orderId: orderId as never } : "skip");
  const submitPayment = useMutation(api.orders.submitPayment);
  const generateUploadUrl = useMutation(api.files.generateUploadUrl);

  const [method, setMethod] = useState<string>("");
  const [transactionId, setTransactionId] = useState("");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!orderId) navigate("/dashboard", { replace: true });
  }, [orderId, navigate]);

  useEffect(() => {
    if (!previewUrl && file) {
      setPreviewUrl(URL.createObjectURL(file));
    }
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const enabledMethods = useMemo(() => paymentInfo?.enabledMethods ?? [], [paymentInfo]);
  useEffect(() => {
    if (!method && enabledMethods.length > 0) setMethod(enabledMethods[0]!);
  }, [enabledMethods, method]);

  if (order === undefined) {
    return (
      <div className="mx-auto flex max-w-3xl items-center justify-center gap-2 px-4 py-32 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading order…
      </div>
    );
  }
  if (order === null) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 px-4 py-32 text-center">
        <AlertCircle className="size-10 text-muted-foreground/50" />
        <p className="text-lg font-semibold">Order not found</p>
        <p className="text-sm text-muted-foreground">This order doesn't exist or belongs to another account.</p>
        <Button className="mt-2 cursor-pointer" onClick={() => navigate("/dashboard")}>
          Go to my account
        </Button>
      </div>
    );
  }

  const status = order.paymentStatus;
  const canPay = status === "pending" || status === "rejected" || status === "info_requested";
  const methodMeta = method ? METHOD_META[method] : null;
  const methodDetails =
    method === "bank"
      ? paymentInfo?.bank
      : method === "easypaisa"
        ? paymentInfo?.easypaisa
        : method === "jazzcash"
          ? paymentInfo?.jazzcash
          : null;

  const handleFileChange = (f: File | null) => {
    setFile(f);
    setPreviewUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!method) {
      toast.error("Please select a payment method");
      return;
    }
    if (!file) {
      toast.error("Please upload your payment screenshot");
      return;
    }
    if (!transactionId.trim()) {
      toast.error("Please enter the Transaction / Reference ID");
      return;
    }
    setSubmitting(true);
    try {
      let storageId: string | undefined;
      if (file) {
        setUploading(true);
        storageId = await uploadFile(file, generateUploadUrl);
      }
      if (!storageId) throw new Error("Upload failed — please try again.");
      await submitPayment({
        orderId: order._id,
        paymentMethod: method as "bank" | "easypaisa" | "jazzcash",
        transactionId: transactionId.trim(),
        screenshotStorageId: storageId,
        customerPhone: phone.trim() || undefined,
      });
      toast.success("Payment submitted! We'll verify it shortly.");
      setFile(null);
      setTransactionId("");
      setPreviewUrl(null);
    } catch (error) {
      toast.error(readableFileError(error), { duration: 6000 });
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  };

  const whatsappMessage = `Hello, I have placed Order #${order.orderNumber} for ${order.items.map((i) => i.name).join(", ")}. My payment has been submitted for verification.`;

  const timeline = [
    { label: "Order placed", done: true, ts: order.createdAt },
    {
      label: "Payment submitted",
      done: status !== "pending",
      ts: order.paymentSubmittedAt ?? null,
    },
    { label: "Payment verified", done: status === "approved", ts: order.approvedAt ?? null },
    { label: "Download unlocked", done: status === "approved", ts: order.approvedAt ?? null },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Order</p>
          <h1 className="text-2xl font-bold tracking-tight">{order.orderNumber}</h1>
        </div>
        <StatusBadge status={status} />
      </div>

      {/* Status banner */}
      {status === "approved" && (
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:flex-row sm:items-center">
          <CheckCircle2 className="size-10 shrink-0 text-emerald-600" />
          <div className="flex-1">
            <p className="text-base font-bold text-emerald-900">Payment verified — downloads unlocked!</p>
            <p className="mt-0.5 text-sm text-emerald-800">
              Your files are ready. Head to your downloads to get them, or reorder if you want to gift this product.
            </p>
          </div>
          <Button className="cursor-pointer bg-emerald-700 hover:bg-emerald-800" onClick={() => navigate("/dashboard?tab=downloads")}>
            Go to downloads <ArrowRight className="size-4" />
          </Button>
        </div>
      )}

      {status === "submitted" && (
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-sky-200 bg-sky-50 p-6 sm:flex-row sm:items-center">
          <Clock3 className="size-10 shrink-0 text-sky-600" />
          <div className="flex-1">
            <p className="text-base font-bold text-sky-900">Payment under review</p>
            <p className="mt-0.5 text-sm text-sky-800">
              We received your screenshot and transaction ID. Our team is verifying your payment — you'll get an
              email the moment your downloads unlock.
            </p>
          </div>
          <Button variant="outline" className="cursor-pointer border-sky-300 bg-white text-sky-800" asChild>
            <a href={whatsappLink(whatsappMessage)} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" /> Track on WhatsApp
            </a>
          </Button>
        </div>
      )}

      {(status === "rejected" || status === "info_requested") && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-start gap-3">
            {status === "rejected" ? (
              <XCircle className="size-6 shrink-0 text-red-600" />
            ) : (
              <AlertCircle className="size-6 shrink-0 text-orange-600" />
            )}
            <div>
              <p className="text-base font-bold text-red-900">
                {status === "rejected" ? "Payment could not be verified" : "We need more information"}
              </p>
              {order.adminNote && (
                <p className="mt-1 text-sm text-red-800">
                  <strong>Reason:</strong> {order.adminNote}
                </p>
              )}
              <p className="mt-1 text-sm text-red-800">
                No problem — upload a new screenshot with the correct Transaction ID below and we'll re-verify.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      <Card className="mt-6 gap-0 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {timeline.map((step, i) => (
            <div key={step.label} className="flex flex-1 items-center gap-3 sm:flex-col sm:gap-1.5 sm:text-center">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2",
                  step.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-muted bg-muted text-muted-foreground",
                )}
              >
                {step.done ? <CheckCircle2 className="size-4" /> : <span className="text-xs font-bold">{i + 1}</span>}
              </span>
              <div className="min-w-0">
                <p className={cn("text-[13px] font-semibold", step.done ? "" : "text-muted-foreground")}>{step.label}</p>
                {step.ts && <p className="text-xs text-muted-foreground">{formatDateTime(step.ts)}</p>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* ---------- Payment section ---------- */}
        <div className="space-y-6">
          {canPay ? (
            <Card className="gap-6 p-6">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Pay & submit proof</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Send <strong className="text-foreground">{formatPKR(order.total)}</strong> using one of the methods
                  below, then upload your receipt.
                </p>
              </div>

              {/* Method selector */}
              <div className="grid gap-3 sm:grid-cols-3">
                {enabledMethods.map((m) => {
                  const meta = METHOD_META[m];
                  if (!meta) return null;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={cn(
                        "flex cursor-pointer flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition-all",
                        method === m ? "border-primary bg-primary/5 ring-1 ring-primary" : "bg-card hover:bg-accent",
                      )}
                    >
                      <meta.icon className={cn("size-5", method === m ? "text-primary" : "text-muted-foreground")} />
                      <span className="text-sm font-semibold">{meta.label}</span>
                      <span className="text-xs text-muted-foreground">{meta.hint}</span>
                    </button>
                  );
                })}
              </div>

              {/* Account details */}
              {methodMeta && methodDetails && (
                <div className="rounded-xl border bg-muted/30 p-5">
                  <div className="mb-1 flex items-center gap-2">
                    <Banknote className="size-4 text-primary" />
                    <h3 className="text-sm font-bold">{methodMeta.label} details</h3>
                  </div>
                  <DetailRow label="Account title" value={String(methodDetails.accountName ?? methodDetails.accountTitle ?? "")} />
                  <DetailRow label="Account number" value={String(methodDetails.number ?? methodDetails.accountNumber ?? "")} />
                  <DetailRow label="Bank name" value={String(methodDetails.bankName ?? "")} />
                  <DetailRow label="IBAN" value={String(methodDetails.iban ?? "")} />
                  <DetailRow label="Branch" value={String(methodDetails.branch ?? "")} />
                  {methodDetails.instructions ? (
                    <p className="mt-3 rounded-lg bg-card px-3 py-2.5 text-[13px] leading-5 text-muted-foreground">
                      {String(methodDetails.instructions)}
                    </p>
                  ) : null}
                  {!methodDetails.accountName && !methodDetails.accountNumber && !methodDetails.iban && (
                    <p className="mt-2 text-[13px] text-muted-foreground">
                      Payment details haven't been configured yet — please{" "}
                      <a href={whatsappLink("Hello! I need the payment details for my order.")} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-2 hover:underline">
                        contact us on WhatsApp
                      </a>{" "}
                      to confirm where to send the payment.
                    </p>
                  )}
                </div>
              )}

              {/* Proof form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Payment screenshot *</Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                  />
                  {previewUrl || file ? (
                    <div className="flex items-center gap-4 rounded-xl border p-3">
                      {previewUrl && (
                        <img src={previewUrl} alt="Payment screenshot preview" className="h-20 w-24 rounded-lg object-cover" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{file?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {file ? `${(file.size / 1024).toFixed(0)} KB` : ""}
                        </p>
                        <button
                          type="button"
                          className="mt-1.5 cursor-pointer text-xs font-medium text-destructive underline-offset-2 hover:underline"
                          onClick={() => handleFileChange(null)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center transition-colors hover:border-primary/50 hover:bg-muted/40"
                    >
                      <Upload className="size-6 text-muted-foreground" />
                      <span className="text-sm font-medium">Tap to upload screenshot</span>
                      <span className="text-xs text-muted-foreground">
                        Bank receipt or Easypaisa/JazzCash SMS screenshot
                      </span>
                    </button>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="txid">Transaction / Reference ID *</Label>
                    <Input
                      id="txid"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="e.g. TID 8347 2910"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone2">WhatsApp number</Label>
                    <Input
                      id="phone2"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0300 1234567"
                    />
                  </div>
                </div>

                <Button type="submit" size="lg" className="w-full cursor-pointer" disabled={submitting || uploading}>
                  {uploading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Uploading…
                    </>
                  ) : submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Submitting…
                    </>
                  ) : (
                    <>
                      <FileText className="size-4" /> Confirm payment & submit for verification
                    </>
                  )}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Downloads unlock automatically once payment is approved.
                </p>
              </form>
            </Card>
          ) : (
            <Card className="gap-5 p-6">
              <div className="flex items-center gap-3">
                <FileText className="size-8 text-primary" />
                <div>
                  <h2 className="text-lg font-bold tracking-tight">Payment details</h2>
                  <p className="text-sm text-muted-foreground">Submitted for verification</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {order.paymentMethod && (
                  <div className="rounded-xl border bg-muted/30 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Payment method</p>
                    <p className="mt-1 text-sm font-semibold capitalize">
                      {order.paymentMethod === "bank" ? "Bank Transfer" : order.paymentMethod}
                    </p>
                  </div>
                )}
                {order.transactionId && (
                  <div className="rounded-xl border bg-muted/30 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Transaction ID</p>
                    <p className="mt-1 break-all text-sm font-semibold">{order.transactionId}</p>
                  </div>
                )}
              </div>
              {order.screenshotUrl && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your screenshot</p>
                  <a href={order.screenshotUrl} target="_blank" rel="noopener noreferrer">
                    <img src={order.screenshotUrl} alt="Payment screenshot" className="max-h-56 rounded-xl border object-cover" />
                  </a>
                </div>
              )}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-[13px] leading-5 text-emerald-800">
                {status === "approved"
                  ? "This order is approved. Thank you for your purchase! 🎉"
                  : "Thanks for your patience! Payments are usually verified within a few hours. You'll get an email the moment your downloads unlock."}
              </div>
            </Card>
          )}

          {/* Support */}
          <Card className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center">
            <MessageCircle className="size-6 shrink-0 text-emerald-600" />
            <div className="flex-1">
              <p className="text-sm font-semibold">Need help with this order?</p>
              <p className="text-[13px] text-muted-foreground">
                Message us on WhatsApp — include your order number {order.orderNumber}.
              </p>
            </div>
            <Button variant="outline" className="cursor-pointer" asChild>
              <a href={whatsappLink(whatsappMessage)} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" /> WhatsApp support
              </a>
            </Button>
          </Card>
        </div>

        {/* ---------- Order summary ---------- */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Order summary</h2>
            <div className="space-y-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-1">
                    <Link to={`/store/${item.slug}`} className="line-clamp-2 text-[13px] font-medium hover:text-primary">
                      {item.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">× {item.quantity}</p>
                  </div>
                  <span className="text-[13px] font-semibold">{formatPKR(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-semibold">{formatPKR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>
                  <span className="font-semibold">− {formatPKR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2 text-base">
                <span className="font-bold">Total</span>
                <span className="font-bold">{formatPKR(order.total)}</span>
              </div>
            </div>
            <div className="rounded-lg bg-muted/50 px-4 py-3 text-[13px] text-muted-foreground">
              <p className="font-semibold text-foreground">Amount to pay: {formatPKR(order.total)}</p>
              <p className="mt-1">Send this exact amount to receive your product faster.</p>
            </div>
          </Card>

          <div className="mt-4">
            <Button variant="ghost" className="cursor-pointer text-muted-foreground" onClick={() => navigate("/dashboard?tab=orders")}>
              ← Back to my orders
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
