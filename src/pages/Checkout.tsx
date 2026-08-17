import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductImage } from "@/components/store/ProductImage";
import { PaymentSteps } from "@/components/store/PaymentSteps";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/lib/cart";
import { formatPKR } from "@/lib/format";
import { ArrowRight, Loader2, Lock, ShoppingBag } from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, couponCode, setCouponCode, clear } = useCart();
  const navigate = useNavigate();
  const createOrder = useMutation(api.orders.create);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [submitting, setSubmitting] = useState(false);

  const couponResult = useQuery(
    api.coupons.validate,
    items.length > 0 && couponCode
      ? {
          code: couponCode,
          subtotal,
          items: items.map((i) => ({
            productId: i.productId as never,
            price: i.price,
            quantity: i.quantity,
          })),
        }
      : "skip",
  );

  const discount = useMemo(() => {
    if (couponResult?.valid) return Math.min(couponResult.discount, subtotal);
    return 0;
  }, [couponResult, subtotal]);

  const total = Math.max(0, subtotal - discount);

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-4 px-4 py-28 text-center">
        <ShoppingBag className="size-12 text-muted-foreground/40" />
        <h1 className="text-2xl font-bold tracking-tight">Nothing to check out</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Your cart is empty. Add some products first, then come back here.
        </p>
        <Button className="mt-2 cursor-pointer" onClick={() => navigate("/store")}>
          Explore products
        </Button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Please fill in your name and email");
      return;
    }
    setSubmitting(true);
    try {
      const result = await createOrder({
        items: items.map((i) => ({ productId: i.productId as never, quantity: i.quantity })),
        customerName: name.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim() || undefined,
        couponCode: couponCode ?? undefined,
      });
      clear();
      toast.success("Order created!");
      navigate(`/order/${result.orderId}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not create your order.";
      toast.error(message, { duration: 6000 });
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Almost there — fill in your details and we'll create your order.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card className="gap-5 p-6">
            <h2 className="flex items-center gap-2 text-base font-bold tracking-tight">
              <Lock className="size-4 text-primary" /> Your details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name *</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Ahmed Raza" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">WhatsApp / mobile number</Label>
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 0300 1234567" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="email">Email *</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
                <p className="text-xs text-muted-foreground">
                  We'll send your order confirmation and download updates here.
                </p>
              </div>
            </div>
          </Card>

          <Card className="gap-4 p-6">
            <h2 className="text-base font-bold tracking-tight">What happens next?</h2>
            <PaymentSteps />
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] leading-5 text-emerald-800">
              After placing the order you'll see the payment instructions, account details and the
              screenshot upload form. Payment is verified manually — usually within a few hours.
            </p>
          </Card>
        </div>

        {/* Summary */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Your order</h2>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.productId} className="flex items-center gap-3">
                  <ProductImage src={item.thumbnailUrl} alt={item.name} className="h-12 w-14 rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">× {item.quantity}</p>
                  </div>
                  <span className="text-[13px] font-semibold">{formatPKR(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            {couponCode && (
              <div className="flex items-center justify-between border-t pt-3 text-[13px]">
                <span className="text-muted-foreground">Coupon {couponCode}</span>
                <button
                  type="button"
                  className="cursor-pointer text-muted-foreground underline-offset-2 hover:underline"
                  onClick={() => setCouponCode(null)}
                >
                  Remove
                </button>
              </div>
            )}
            <div className="space-y-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-semibold">{formatPKR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-semibold">− {formatPKR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2 text-base">
                <span className="font-bold">Total (PKR)</span>
                <span className="font-bold">{formatPKR(total)}</span>
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full cursor-pointer" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Creating order…
                </>
              ) : (
                <>
                  Place order — {formatPKR(total)} <ArrowRight className="size-4" />
                </>
              )}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Bank Transfer · Easypaisa · JazzCash — verified by our team
            </p>
          </Card>
        </div>
      </form>
    </div>
  );
}
