import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProductImage } from "@/components/store/ProductImage";
import { useCart } from "@/lib/cart";
import { formatPKR } from "@/lib/format";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

export default function Cart() {
  const { items, subtotal, setQuantity, removeItem, couponCode, setCouponCode } = useCart();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState(couponCode ?? "");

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

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponCode(code);
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-4 px-4 py-28 text-center">
        <ShoppingBag className="size-12 text-muted-foreground/40" />
        <h1 className="text-2xl font-bold tracking-tight">Your cart is empty</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Browse the store and add some trackers, planners or ebooks — they'll be ready the moment your payment is verified.
        </p>
        <Button className="mt-2 cursor-pointer" onClick={() => navigate("/store")}>
          Explore products <ArrowRight className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Your cart</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {items.length} item{items.length === 1 ? "" : "s"} — digital delivery, instant after verification
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.productId} className="flex gap-4 rounded-xl border bg-card p-4">
              <Link to={`/store/${item.slug}`} className="shrink-0">
                <ProductImage
                  src={item.thumbnailUrl}
                  alt={item.name}
                  className="h-20 w-24 rounded-lg"
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link to={`/store/${item.slug}`} className="line-clamp-1 text-sm font-semibold hover:text-primary">
                  {item.name}
                </Link>
                <p className="mt-0.5 text-xs text-muted-foreground">{item.format || "Digital product"}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <div className="flex items-center rounded-lg border">
                    <button
                      className="cursor-pointer p-1.5 text-muted-foreground hover:text-foreground"
                      onClick={() => setQuantity(item.productId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      className="cursor-pointer p-1.5 text-muted-foreground hover:text-foreground"
                      onClick={() => setQuantity(item.productId, item.quantity + 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <button
                    className="cursor-pointer text-muted-foreground transition-colors hover:text-destructive"
                    onClick={() => {
                      removeItem(item.productId);
                      toast.info("Removed from cart");
                    }}
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[15px] font-bold">{formatPKR(item.price * item.quantity)}</p>
                {item.salePrice !== null && item.salePrice !== item.price && (
                  <p className="text-xs text-muted-foreground line-through">
                    {formatPKR(item.price * item.quantity)}
                  </p>
                )}
              </div>
            </div>
          ))}

          <div className="pt-2">
            <Button variant="ghost" className="cursor-pointer text-muted-foreground" onClick={() => navigate("/store")}>
              ← Continue shopping
            </Button>
          </div>
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Order summary</h2>

            {/* coupon */}
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Tag className="size-3.5" /> Coupon code
              </p>
              <div className="flex gap-2">
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="e.g. WELCOME10"
                  className="h-9 flex-1 font-mono text-sm uppercase"
                  onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                />
                <Button size="sm" variant="outline" className="h-9 cursor-pointer" onClick={handleApplyCoupon}>
                  Apply
                </Button>
              </div>
              {couponCode && (
                <div className="flex items-center justify-between text-xs">
                  {couponResult?.valid ? (
                    <span className="font-medium text-emerald-700">{couponResult.message}</span>
                  ) : (
                    <span className="font-medium text-destructive">
                      {couponResult?.message ?? "Checking coupon…"}
                    </span>
                  )}
                  <button
                    className="cursor-pointer text-muted-foreground underline-offset-2 hover:underline"
                    onClick={() => {
                      setCouponCode(null);
                      setCouponInput("");
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2 border-t pt-4 text-sm">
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
                <span className="font-bold">Total</span>
                <span className="font-bold">{formatPKR(total)}</span>
              </div>
            </div>

            <Button size="lg" className="w-full cursor-pointer" onClick={() => navigate("/checkout")}>
              Checkout securely <ArrowRight className="size-4" />
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Pay with Bank Transfer · Easypaisa · JazzCash
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
