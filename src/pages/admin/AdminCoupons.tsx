import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/lib/format";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";

export default function AdminCoupons() {
  const coupons = useQuery(api.coupons.listAdmin);
  const create = useMutation(api.coupons.create);
  const update = useMutation(api.coupons.update);
  const remove = useMutation(api.coupons.remove);

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);

  if (!coupons) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading coupons…
      </div>
    );
  }

  const handleCreate = async () => {
    if (!code.trim()) return toast.error("Coupon code is required");
    const valueNum = Number(value);
    if (!valueNum || valueNum <= 0) return toast.error("Enter a valid value");
    setSaving(true);
    try {
      await create({
        code: code.trim(),
        type,
        value: valueNum,
        minOrderAmount: minOrder ? Number(minOrder) : undefined,
        maxUses: maxUses ? Number(maxUses) : undefined,
        expiresAt: expiresAt ? new Date(expiresAt).getTime() : undefined,
      });
      toast.success("Coupon created");
      setOpen(false);
      setCode("");
      setValue("");
      setMinOrder("");
      setMaxUses("");
      setExpiresAt("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create coupon");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Coupons</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Percentage or fixed discounts, with usage limits and expiry dates.
          </p>
        </div>
        <Button className="cursor-pointer" onClick={() => setOpen(true)}>
          <Plus className="size-4" /> Add coupon
        </Button>
      </div>

      {coupons.length === 0 ? (
        <div className="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground">
          No coupons yet — try creating a welcome discount like WELCOME10.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <Card key={c._id} className={`gap-4 p-5 ${c.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-base font-bold">{c.code}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {c.type === "percent" ? `${c.value}% off` : `Rs ${c.value.toLocaleString()} off`}
                  </p>
                </div>
                <Switch
                  checked={c.isActive}
                  onCheckedChange={(v) => update({ id: c._id, isActive: v }).catch(() => {})}
                  className="cursor-pointer"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 border-t pt-3 text-xs text-muted-foreground">
                {c.minOrderAmount !== undefined && <Badge variant="secondary">Min Rs {c.minOrderAmount.toLocaleString()}</Badge>}
                {c.maxUses !== undefined && (
                  <Badge variant="secondary">Used {c.usedCount}/{c.maxUses}</Badge>
                )}
                {c.expiresAt !== undefined && (
                  <Badge variant={c.expiresAt < Date.now() ? "destructive" : "outline"}>
                    {c.expiresAt < Date.now() ? "Expired" : `Until ${formatDate(c.expiresAt)}`}
                  </Badge>
                )}
                {(c.productIds?.length ?? 0) > 0 && <Badge variant="secondary">{c.productIds!.length} products</Badge>}
                {(c.categoryIds?.length ?? 0) > 0 && <Badge variant="secondary">{c.categoryIds!.length} categories</Badge>}
              </div>
              <div className="flex justify-end border-t pt-3">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="cursor-pointer text-destructive"
                  onClick={async () => {
                    await remove({ id: c._id });
                    toast.success("Coupon deleted");
                  }}
                  aria-label="Delete coupon"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add coupon</DialogTitle>
            <DialogDescription>Customers enter this code at checkout.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-code">Code *</Label>
                <Input id="c-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SAVE10" className="font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Discount type</Label>
                <Select value={type} onValueChange={(v) => setType(v as "percent" | "fixed")}>
                  <SelectTrigger className="cursor-pointer"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed amount (Rs)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Value *</Label>
                <Input type="number" min="1" value={value} onChange={(e) => setValue(e.target.value)} placeholder={type === "percent" ? "10" : "500"} />
              </div>
              <div className="space-y-1.5">
                <Label>Min order amount (optional)</Label>
                <Input type="number" min="0" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="500" />
              </div>
              <div className="space-y-1.5">
                <Label>Max uses (optional)</Label>
                <Input type="number" min="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} placeholder="100" />
              </div>
              <div className="space-y-1.5">
                <Label>Expires (optional)</Label>
                <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Product- and category-specific coupons can be extended later — this form covers store-wide discounts.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" className="cursor-pointer" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="cursor-pointer" onClick={handleCreate} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />} Create coupon
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
