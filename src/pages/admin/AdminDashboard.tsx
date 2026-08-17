import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/store/StatusBadge";
import { formatPKR, timeAgo } from "@/lib/format";
import { useQuery } from "convex/react";
import {
  Banknote,
  CheckCircle2,
  Clock3,
  Loader2,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { Link } from "react-router";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function AdminDashboard() {
  const stats = useQuery(api.admin.dashboardStats);

  if (!stats) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading dashboard…
      </div>
    );
  }

  const cards = [
    { label: "Total revenue", value: formatPKR(stats.totalRevenue), icon: Banknote, sub: "from approved orders" },
    { label: "Today's sales", value: formatPKR(stats.todaySales), icon: TrendingUp, sub: "approved today" },
    { label: "Total orders", value: String(stats.totalOrders), icon: ShoppingBag, sub: "all time" },
    { label: "Pending payments", value: String(stats.pendingCount), icon: Clock3, sub: "need attention" },
    { label: "Approved", value: String(stats.statusCounts.approved), icon: CheckCircle2, sub: "payments verified" },
    { label: "Rejected", value: String(stats.statusCounts.rejected), icon: XCircle, sub: "payments rejected" },
    { label: "Customers", value: String(stats.totalCustomers), icon: Users, sub: "registered accounts" },
    { label: "Products", value: String(stats.totalProducts), icon: Package, sub: `${stats.publishedProducts} published` },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your store at a glance — revenue, orders and payments.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="gap-1.5 p-5">
            <div className="flex items-center justify-between">
              <c.icon className="size-5 text-primary" />
            </div>
            <p className="text-lg font-bold tracking-tight sm:text-xl">{c.value}</p>
            <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
            <p className="text-[11px] text-muted-foreground/70">{c.sub}</p>
          </Card>
        ))}
      </div>

      {/* Chart */}
      <Card className="gap-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">Revenue — last 14 days</h2>
          <Badge variant="secondary">approved payments</Badge>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))}
              />
              <Tooltip
                formatter={(value) => [formatPKR(Number(value)), "Revenue"]}
                labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top products */}
        <Card className="gap-4 p-6">
          <h2 className="text-base font-bold tracking-tight">Most popular products</h2>
          {stats.topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sales yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.topProducts.map((p, i) => (
                <div key={p.name} className="flex items-center gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.qty} sold · {formatPKR(p.revenue)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent payments to verify */}
        <Card className="gap-4 p-6">
          <h2 className="text-base font-bold tracking-tight">Recent payment submissions</h2>
          {stats.recentPayments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing waiting for verification. 🎉</p>
          ) : (
            <div className="space-y-3">
              {stats.recentPayments.map((p) => (
                <Link
                  key={p._id}
                  to={`/admin/orders/${p._id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-3 transition-colors hover:border-primary/30"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{p.orderNumber}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {p.customerName} · {p.paymentMethod} · {p.transactionId}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold">{formatPKR(p.total)}</p>
                    <p className="text-[11px] text-muted-foreground">{timeAgo(p.paymentSubmittedAt)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent orders */}
      <Card className="gap-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">Recent orders</h2>
          <Link to="/admin/orders" className="text-sm font-medium text-primary hover:underline">
            View all
          </Link>
        </div>
        {stats.recentOrders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="pb-2 pr-4 font-semibold">Order</th>
                  <th className="pb-2 pr-4 font-semibold">Customer</th>
                  <th className="pb-2 pr-4 font-semibold">Total</th>
                  <th className="pb-2 pr-4 font-semibold">Status</th>
                  <th className="pb-2 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((o) => (
                  <tr key={o._id} className="border-b last:border-0">
                    <td className="py-2.5 pr-4">
                      <Link to={`/admin/orders/${o._id}`} className="font-semibold text-primary hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-4 text-muted-foreground">{o.customerName}</td>
                    <td className="py-2.5 pr-4 font-semibold">{formatPKR(o.total)}</td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge status={o.paymentStatus} />
                    </td>
                    <td className="py-2.5 text-muted-foreground">{timeAgo(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
