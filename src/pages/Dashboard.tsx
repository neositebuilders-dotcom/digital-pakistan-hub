import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/store/StatusBadge";
import { useAuth } from "@/hooks/use-auth";
import { formatBytes, formatDate, formatPKR } from "@/lib/format";
import type { OrderSummary } from "@/lib/types";
import {
  ArrowRight,
  BadgeCheck,
  Download,
  FileDown,
  Loader2,
  Lock,
  LogOut,
  Package,
  Shield,
  ShoppingBag,
  User,
  Wallet,
} from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "overview", label: "Overview", icon: ShoppingBag },
  { id: "orders", label: "My orders", icon: Package },
  { id: "downloads", label: "My downloads", icon: Download },
  { id: "profile", label: "Profile", icon: User },
];

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") ?? "overview";

  const orders = useQuery(api.orders.myOrders);
  const downloads = useQuery(api.downloads.getDownloads);
  const profile = useQuery(api.settings.myProfile);
  const becomeAdmin = useMutation(api.settings.becomeAdmin);
  const updateProfile = useMutation(api.settings.updateProfile);
  const recordDownload = useMutation(api.downloads.recordDownload);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  // First signed-in user becomes the store admin (bootstrap).
  useEffect(() => {
    if (user && !user.role) {
      becomeAdmin().catch(() => {});
    }
  }, [user, becomeAdmin]);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setPhone(profile.phone);
    }
  }, [profile]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const setTab = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", id);
    setSearchParams(next, { replace: true });
  };

  const handleDownload = async (orderId: string, productId: string, storageId: string, url: string) => {
    try {
      await recordDownload({ orderId: orderId as never, productId: productId as never, storageId });
      window.open(url, "_blank");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Download failed");
    }
  };

  if (orders === undefined || downloads === undefined || profile === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading your account…
      </div>
    );
  }

  const approved = orders.filter((o) => o.paymentStatus === "approved");
  const pendingPayments = orders.filter((o) => o.paymentStatus === "submitted");
  const totalSpent = approved.reduce((s, o) => s + o.total, 0);

  const stats = [
    { label: "Total purchases", value: String(approved.length), icon: BadgeCheck },
    { label: "Pending payments", value: String(pendingPayments.length), icon: Wallet },
    { label: "Downloads ready", value: String(downloads.length), icon: Download },
    { label: "Total spent", value: formatPKR(totalSpent), icon: ShoppingBag },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-60 lg:shrink-0">
        <div className="flex items-center gap-3 lg:mb-6">
          <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
            {(user?.name ?? user?.email ?? "U").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{user?.name || "My account"}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
        <nav className="mt-4 flex gap-1 overflow-x-auto lg:flex-col">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <t.icon className="size-4" /> {t.label}
            </button>
          ))}
          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <Shield className="size-4" /> Admin panel
            </Link>
          )}
          <button
            onClick={handleSignOut}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </nav>
      </aside>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold tracking-tight">
          {tab === "overview" && "Overview"}
          {tab === "orders" && "My orders"}
          {tab === "downloads" && "My downloads"}
          {tab === "profile" && "Profile"}
        </h1>

        {tab === "overview" && (
          <div className="mt-6 space-y-8">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {stats.map((s) => (
                <Card key={s.label} className="gap-2 p-5">
                  <s.icon className="size-5 text-primary" />
                  <p className="text-xl font-bold tracking-tight">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </Card>
              ))}
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold tracking-tight">Recent orders</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  className="cursor-pointer text-muted-foreground"
                  onClick={() => setTab("orders")}
                >
                  View all <ArrowRight className="size-3.5" />
                </Button>
              </div>
              {orders.length === 0 ? (
                <EmptyOrders onBrowse={() => navigate("/store")} />
              ) : (
                <div className="space-y-2">
                  {orders.slice(0, 5).map((o) => (
                    <OrderRow key={o._id} order={o} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div className="mt-6">
            {orders.length === 0 ? (
              <EmptyOrders onBrowse={() => navigate("/store")} />
            ) : (
              <div className="space-y-2">
                {orders.map((o) => (
                  <OrderRow key={o._id} order={o} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "downloads" && (
          <div className="mt-6">
            {downloads.length === 0 ? (
              <Card className="items-center gap-3 p-10 text-center">
                <Lock className="size-8 text-muted-foreground/40" />
                <p className="text-base font-semibold">No downloads available yet</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Once your payment is verified, all your purchased files will appear here automatically.
                </p>
                <Button className="mt-2 cursor-pointer" onClick={() => navigate("/store")}>
                  Browse products
                </Button>
              </Card>
            ) : (
              <div className="space-y-6">
                {downloads.map((group) => (
                  <Card key={`${group.orderId}-${group.productId}`} className="gap-5 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-base font-bold tracking-tight">{group.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          Order {group.orderNumber} · Purchased {formatDate(group.approvedAt)}
                        </p>
                      </div>
                      <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                        <BadgeCheck className="size-3" /> Verified purchase
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      {group.files.map((f) => (
                        <div
                          key={f.storageId}
                          className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/30 px-4 py-3"
                        >
                          <FileDown className="size-4 shrink-0 text-primary" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{f.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatBytes(f.size)}
                              {f.limit !== null && ` · ${f.downloads}/${f.limit} downloads used`}
                              {f.limit === null && f.downloads > 0 && ` · ${f.downloads} downloads`}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            className="cursor-pointer"
                            disabled={f.remaining === 0}
                            onClick={() => handleDownload(group.orderId, group.productId, f.storageId, f.url)}
                          >
                            {f.remaining === 0 ? (
                              "Limit reached"
                            ) : (
                              <>
                                <Download className="size-3.5" /> Download
                              </>
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "profile" && (
          <div className="mt-6 max-w-xl">
            <Card className="gap-5 p-6">
              <h2 className="text-base font-bold tracking-tight">Account details</h2>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="p-name">Full name</Label>
                  <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-email">Email</Label>
                  <Input id="p-email" value={profile.email} disabled className="bg-muted" />
                  <p className="text-xs text-muted-foreground">
                    You sign in with a one-time code sent to this email — no password needed.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-phone">WhatsApp / mobile number</Label>
                  <Input id="p-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0300 1234567" />
                </div>
                <Button
                  className="cursor-pointer"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await updateProfile({ name, phone: phone || undefined });
                      toast.success("Profile updated");
                    } catch (error) {
                      toast.error(error instanceof Error ? error.message : "Could not update profile");
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  {saving && <Loader2 className="size-4 animate-spin" />} Save changes
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

function OrderRow({ order }: { order: OrderSummary }) {
  return (
    <Link
      to={`/order/${order._id}`}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/30"
    >
      <div className="min-w-0">
        <p className="text-sm font-bold">{order.orderNumber}</p>
        <p className="truncate text-xs text-muted-foreground">
          {order.itemNames.join(", ")} · {formatDate(order.createdAt)}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold">{formatPKR(order.total)}</span>
        <StatusBadge status={order.paymentStatus} />
        <ArrowRight className="size-4 text-muted-foreground" />
      </div>
    </Link>
  );
}

function EmptyOrders({ onBrowse }: { onBrowse: () => void }) {
  return (
    <Card className="items-center gap-3 p-10 text-center">
      <ShoppingBag className="size-8 text-muted-foreground/40" />
      <p className="text-base font-semibold">No orders yet</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        When you place your first order it will show up here with its payment status.
      </p>
      <Button className="mt-2 cursor-pointer" onClick={onBrowse}>
        Start shopping
      </Button>
    </Card>
  );
}
