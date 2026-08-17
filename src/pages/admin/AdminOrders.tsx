import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/store/StatusBadge";
import { formatPKR, timeAgo } from "@/lib/format";
import { Search } from "lucide-react";
import { useQuery } from "convex/react";
import { useState } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Awaiting payment" },
  { value: "submitted", label: "Pending verification" },
  { value: "info_requested", label: "More info" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export default function AdminOrders() {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  const orders = useQuery(api.admin.listOrders, {
    status,
    search: debounced || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review payments, approve or reject, and manage download access.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setTimeout(() => setDebounced(e.target.value), 300);
            }}
            placeholder="Search order #, customer, email, TID…"
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatus(f.value)}
            className={cn(
              "cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
              status === f.value
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-accent",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {orders === undefined ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Loading orders…</p>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground">
          No orders match this filter.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Method</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id} className="border-b transition-colors last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link to={`/admin/orders/${o._id}`} className="font-semibold text-primary hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.customerName}</p>
                      <p className="text-xs text-muted-foreground">{o.customerEmail}</p>
                    </td>
                    <td className="max-w-56 truncate px-4 py-3 text-muted-foreground">{o.itemNames.join(", ")}</td>
                    <td className="px-4 py-3 font-semibold">{formatPKR(o.total)}</td>
                    <td className="px-4 py-3 capitalize text-muted-foreground">
                      {o.paymentMethod ? (o.paymentMethod === "bank" ? "Bank Transfer" : o.paymentMethod) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{timeAgo(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
