import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/store/StatusBadge";
import { formatDateTime, formatPKR, timeAgo } from "@/lib/format";
import { ArrowLeft, CheckCircle2, Download, Info, Loader2, XCircle } from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const order = useQuery(api.admin.getOrder, id ? { id: id as never } : "skip");
  const updateStatus = useMutation(api.admin.updateOrderStatus);
  const setDownloadGrant = useMutation(api.admin.setDownloadGrant);

  const [note, setNote] = useState("");
  const [acting, setActing] = useState<string | null>(null);

  if (!order) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading order…
      </div>
    );
  }

  const act = async (status: "approved" | "rejected" | "info_requested" | "pending", label: string) => {
    if (acting) return;
    setActing(label);
    try {
      await updateStatus({ orderId: order._id, status, note: note.trim() || undefined });
      toast.success(status === "approved" ? "Payment approved — downloads granted" : `Order marked ${label.toLowerCase()}`);
      setNote("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/orders" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Back to orders
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{order.orderNumber}</h1>
            <StatusBadge status={order.paymentStatus} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          {order.downloadGranted ? (
            <Button
              variant="outline"
              className="cursor-pointer"
              disabled={!!acting}
              onClick={async () => {
                await setDownloadGrant({ orderId: order._id, granted: false });
                toast.info("Download access revoked");
              }}
            >
              <Download className="size-4" /> Revoke access
            </Button>
          ) : (
            <Button
              variant="outline"
              className="cursor-pointer"
              disabled={!!acting}
              onClick={async () => {
                await setDownloadGrant({ orderId: order._id, granted: true });
                toast.success("Download access granted manually");
              }}
            >
              <Download className="size-4" /> Grant access
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Left column */}
        <div className="space-y-6">
          {/* Payment verification */}
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Payment verification</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border bg-muted/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Amount</p>
                <p className="mt-1 text-lg font-bold">{formatPKR(order.total)}</p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Method</p>
                <p className="mt-1 text-sm font-semibold capitalize">
                  {order.paymentMethod ? (order.paymentMethod === "bank" ? "Bank Transfer" : order.paymentMethod) : "—"}
                </p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Transaction ID</p>
                <p className="mt-1 break-all text-sm font-semibold">{order.transactionId || "—"}</p>
              </div>
            </div>

            {order.screenshotUrl ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Payment screenshot
                </p>
                <a href={order.screenshotUrl} target="_blank" rel="noopener noreferrer">
                  <img
                    src={order.screenshotUrl}
                    alt="Payment screenshot"
                    className="max-h-96 w-full rounded-xl border object-contain bg-muted/40"
                  />
                </a>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                No payment screenshot submitted yet.
              </div>
            )}

            {order.paymentStatus !== "approved" && (
              <div className="space-y-3 border-t pt-5">
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a note… (shown to the customer for rejections / info requests)"
                  rows={2}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="cursor-pointer bg-emerald-700 hover:bg-emerald-800"
                    disabled={!!acting}
                    onClick={() => act("approved", "Approving")}
                  >
                    {acting === "Approving" ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                    Approve payment
                  </Button>
                  <Button
                    variant="outline"
                    className="cursor-pointer"
                    disabled={!!acting}
                    onClick={() => act("info_requested", "Requesting info")}
                  >
                    <Info className="size-4" /> Request new screenshot
                  </Button>
                  <Button
                    variant="destructive"
                    className="cursor-pointer"
                    disabled={!!acting}
                    onClick={() => act("rejected", "Rejecting")}
                  >
                    {acting === "Rejecting" ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                    Reject payment
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Order items */}
          <Card className="gap-4 p-6">
            <h2 className="text-base font-bold tracking-tight">Purchased products</h2>
            <div className="space-y-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-3">
                  <div className="min-w-0">
                    <Link to={`/store/${item.slug}`} className="line-clamp-1 text-sm font-medium hover:text-primary">
                      {item.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">Qty × {item.quantity}</p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold">{formatPKR(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatPKR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>
                  <span>− {formatPKR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2 text-base font-bold">
                <span>Total</span>
                <span>{formatPKR(order.total)}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card className="gap-4 p-6">
            <h2 className="text-base font-bold tracking-tight">Customer</h2>
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold">{order.customerName}</p>
              <p className="text-muted-foreground">{order.customerEmail}</p>
              {order.customerPhone && <p className="text-muted-foreground">{order.customerPhone}</p>}
              <p className="text-xs text-muted-foreground">
                Registered {order.customer.createdAt ? timeAgo(order.customer.createdAt) : "—"}
              </p>
            </div>
            <Badge variant="secondary" className="w-fit">role: {order.customer.role}</Badge>
          </Card>

          <Card className="gap-4 p-6">
            <h2 className="text-base font-bold tracking-tight">Notes & history</h2>
            {(order.notes ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No notes yet.</p>
            ) : (
              <div className="space-y-3">
                {[...(order.notes ?? [])].reverse().map((n, i) => (
                  <div key={i} className="rounded-lg border bg-muted/30 px-3.5 py-2.5">
                    <p className="text-[13px] leading-5">{n.text}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {n.by} · {formatDateTime(n.at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
