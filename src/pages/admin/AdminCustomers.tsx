import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/store/StatusBadge";
import { formatDate, formatPKR, timeAgo } from "@/lib/format";
import { Loader2, Search } from "lucide-react";
import { useQuery } from "convex/react";
import { useState } from "react";

interface Customer {
  _id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: number;
  totalOrders: number;
  approvedOrders: number;
  totalSpend: number;
  purchasedProducts: string[];
}

export default function AdminCustomers() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);

  const customers = useQuery(api.admin.listCustomers, { search: debounced || undefined });
  const downloadHistory = useQuery(
    api.downloads.adminDownloadHistory,
    selected ? { userId: selected._id as never } : "skip",
  );

  if (!customers) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading customers…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {customers.length} registered customer{customers.length === 1 ? "" : "s"}.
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
            placeholder="Search name, email, phone…"
            className="pl-9"
          />
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground">
          No customers yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold">Orders</th>
                  <th className="px-4 py-3 font-semibold">Total spend</th>
                  <th className="px-4 py-3 font-semibold">Purchased</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr
                    key={c._id}
                    className="cursor-pointer border-b last:border-0 hover:bg-muted/30"
                    onClick={() => setSelected(c)}
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.name || "—"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-muted-foreground">{c.email}</p>
                      {c.phone && <p className="text-xs text-muted-foreground">{c.phone}</p>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{c.approvedOrders}/{c.totalOrders} paid</Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold">{formatPKR(c.totalSpend)}</td>
                    <td className="max-w-64 truncate px-4 py-3 text-muted-foreground">
                      {c.purchasedProducts.length ? c.purchasedProducts.join(", ") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.name || "Customer"}</DialogTitle>
                <DialogDescription className="break-all">
                  {selected.email} · joined {timeAgo(selected.createdAt)}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-3 gap-3">
                <Card className="gap-1 p-4">
                  <p className="text-lg font-bold">{selected.totalOrders}</p>
                  <p className="text-xs text-muted-foreground">Orders</p>
                </Card>
                <Card className="gap-1 p-4">
                  <p className="text-lg font-bold">{selected.approvedOrders}</p>
                  <p className="text-xs text-muted-foreground">Paid</p>
                </Card>
                <Card className="gap-1 p-4">
                  <p className="text-lg font-bold">{formatPKR(selected.totalSpend)}</p>
                  <p className="text-xs text-muted-foreground">Spent</p>
                </Card>
              </div>

              {selected.purchasedProducts.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Purchased products</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.purchasedProducts.map((p) => (
                      <Badge key={p} variant="secondary">{p}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {downloadHistory && downloadHistory.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download history</p>
                  <div className="max-h-44 space-y-1.5 overflow-y-auto">
                    {downloadHistory.map((d) => (
                      <div key={d._id} className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-[13px]">
                        <span className="truncate">{d.fileName}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(d.downloadedAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-lg border bg-muted/30 px-4 py-3 text-[13px] text-muted-foreground">
                For this customer's full order history, search their email in the{" "}
                <span className="font-semibold text-foreground">Orders</span> section.
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
