import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/lib/types";

const MAP: Record<OrderStatus, { label: string; className: string }> = {
  pending: {
    label: "Awaiting payment",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  submitted: {
    label: "Pending verification",
    className: "border-sky-200 bg-sky-50 text-sky-700",
  },
  info_requested: {
    label: "More info needed",
    className: "border-orange-200 bg-orange-50 text-orange-700",
  },
  approved: {
    label: "Payment approved",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  rejected: {
    label: "Payment rejected",
    className: "border-red-200 bg-red-50 text-red-700",
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = MAP[status] ?? MAP.pending;
  return <Badge variant="outline" className={meta.className}>{meta.label}</Badge>;
}
