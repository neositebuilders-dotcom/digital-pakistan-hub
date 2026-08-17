import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductImage } from "@/components/store/ProductImage";
import { StarRating } from "@/components/store/StarRating";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/lib/cart";
import { formatBytes, formatDate, formatPKR } from "@/lib/format";
import { useStore } from "@/lib/store-context";
import {
  Check,
  ChevronRight,
  FileCheck2,
  FileDown,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Zap,
} from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const { whatsappLink } = useStore();

  const product = useQuery(api.products.getBySlug, { slug: slug ?? "" });
  const related = useQuery(
    api.products.related,
    product ? { productId: product._id, limit: 4 } : "skip",
  );
  const submitReviewMutation = useMutation(api.reviews.add);

  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  if (product === undefined) {
    return (
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-32 text-sm text-muted-foreground">
        Loading product…
      </div>
    );
  }
  if (product === null) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-3 px-4 py-32 text-center">
        <p className="text-lg font-semibold">Product not found</p>
        <p className="text-sm text-muted-foreground">It may have been removed or is no longer available.</p>
        <Button className="mt-2 cursor-pointer" onClick={() => navigate("/store")}>
          Browse all products
        </Button>
      </div>
    );
  }

  const price = product.salePrice ?? product.price;
  const images = [product.thumbnailUrl, ...product.gallery].filter(Boolean) as string[];

  const handleAddToCart = () => {
    addItem(
      {
        productId: product._id,
        slug: product.slug,
        name: product.name,
        price,
        salePrice: product.salePrice,
        thumbnailUrl: product.thumbnailUrl,
        format: product.format,
      },
      qty,
    );
    toast.success("Added to cart", { description: product.name });
  };

  const handleBuyNow = () => {
    addItem(
      {
        productId: product._id,
        slug: product.slug,
        name: product.name,
        price,
        salePrice: product.salePrice,
        thumbnailUrl: product.thumbnailUrl,
        format: product.format,
      },
      qty,
    );
    navigate("/checkout");
  };

  const handleSubmitReview = async () => {
    if (!isAuthenticated) {
      toast.info("Sign in to review this product");
      navigate("/auth?returnTo=" + encodeURIComponent(`/store/${product.slug}`));
      return;
    }
    setSubmittingReview(true);
    try {
      await submitReviewMutation({ productId: product._id, rating: reviewRating, comment: reviewComment });
      toast.success("Review submitted — thank you!");
      setReviewComment("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const descriptionParagraphs = product.description.split("\n").filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 md:pb-16">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild><Link to="/store">Store</Link></BreadcrumbLink>
          </BreadcrumbItem>
          {product.categoryName && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to={`/store?category=${product.categoryId}`}> {product.categoryName}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
            </>
          )}
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="line-clamp-1">{product.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        {/* ---------- Gallery ---------- */}
        <div>
          <div className="overflow-hidden rounded-2xl border bg-card">
            <ProductImage
              src={images[activeImage] ?? product.thumbnailUrl}
              alt={product.name}
              className="aspect-[4/3] w-full"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    "h-20 w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-colors",
                    i === activeImage ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  <ProductImage src={img} alt={`${product.name} preview ${i + 1}`} className="h-full w-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- Buy box ---------- */}
        <div id="buy-box">
          <div className="flex flex-wrap items-center gap-2">
            {product.categoryName && (
              <Badge variant="outline" className="text-primary">{product.categoryName}</Badge>
            )}
            {product.bestseller && (
              <Badge className="bg-amber-500 text-white hover:bg-amber-500"><Zap className="size-3" /> Bestseller</Badge>
            )}
            {product.discountPercent !== null && product.discountPercent > 0 && (
              <Badge className="bg-destructive text-white hover:bg-destructive">-{product.discountPercent}% OFF</Badge>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{product.name}</h1>
          {product.rating.count > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <StarRating value={product.rating.avg} count={product.rating.count} />
              <span className="text-xs text-muted-foreground">{product.rating.avg.toFixed(1)} average</span>
            </div>
          )}

          <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{product.shortDescription}</p>

          <div className="mt-5 flex items-end gap-3">
            <span className="text-3xl font-bold tracking-tight">{formatPKR(price)}</span>
            {product.salePrice !== null && (
              <>
                <span className="pb-1 text-sm text-muted-foreground line-through">{formatPKR(product.price)}</span>
                <span className="pb-1 text-sm font-semibold text-emerald-700">Save {formatPKR(product.price - price)}</span>
              </>
            )}
          </div>

          {/* file info chips */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: "Format", value: product.format || "Digital" },
              { label: "Size", value: product.fileSize || "—" },
              { label: "Files", value: String(product.files.length || 1) },
              { label: "Delivery", value: "Instant" },
            ].map((chip) => (
              <div key={chip.label} className="rounded-lg border bg-muted/40 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{chip.label}</p>
                <p className="mt-0.5 truncate text-[13px] font-semibold">{chip.value}</p>
              </div>
            ))}
          </div>

          {/* features checklist */}
          {product.features.length > 0 && (
            <ul className="mt-5 space-y-2">
              {product.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          )}

          {/* qty + CTAs */}
          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-lg border">
              <button
                className="cursor-pointer p-2.5 text-muted-foreground hover:text-foreground"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold">{qty}</span>
              <button
                className="cursor-pointer p-2.5 text-muted-foreground hover:text-foreground"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                aria-label="Increase quantity"
              >
                <Plus className="size-4" />
              </button>
            </div>
            <Button size="lg" className="flex-1 cursor-pointer text-[15px]" onClick={handleBuyNow}>
              Buy now — {formatPKR(price * qty)}
            </Button>
          </div>
          <Button variant="outline" className="mt-2.5 w-full cursor-pointer" onClick={handleAddToCart}>
            <ShoppingCart className="size-4" /> Add to cart
          </Button>

          {/* trust row */}
          <div className="mt-5 grid grid-cols-3 gap-2 border-t pt-4 text-center">
            {[
              { icon: Zap, label: "Instant access" },
              { icon: ShieldCheck, label: "Secure payment" },
              { icon: Lock, label: "Verified only" },
            ].map((t) => (
              <div key={t.label} className="flex flex-col items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <t.icon className="size-4 text-primary" /> {t.label}
              </div>
            ))}
          </div>

          <a
            href={whatsappLink(`Hello! I have a question about "${product.name}" before buying.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
          >
            <MessageCircle className="size-4" /> Questions? Chat with us on WhatsApp
          </a>
        </div>
      </div>

      {/* ---------- Details ---------- */}
      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="gap-4 p-6">
            <h2 className="text-lg font-bold tracking-tight">About this product</h2>
            <div className="space-y-3 text-sm leading-6 text-muted-foreground">
              {descriptionParagraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {product.tags.map((t) => (
                  <Badge key={t} variant="secondary" className="font-normal">{t}</Badge>
                ))}
              </div>
            )}
          </Card>

          {product.whatsIncluded.length > 0 && (
            <Card className="gap-4 p-6">
              <h2 className="text-lg font-bold tracking-tight">What's included</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {product.whatsIncluded.map((w) => (
                  <li key={w} className="flex items-start gap-2 text-sm">
                    <FileCheck2 className="mt-0.5 size-4 shrink-0 text-primary" /> {w}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="gap-4 p-6">
            <h2 className="text-lg font-bold tracking-tight">Your files</h2>
            <div className="space-y-2.5">
              {product.files.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Files are being finalised — they'll be added to your downloads after purchase.
                </p>
              )}
              {product.files.map((f, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-3">
                  <FileDown className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{f.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {f.format ?? "File"} · {formatBytes(f.size)}
                    </p>
                  </div>
                  <Lock className="size-4 shrink-0 text-muted-foreground/50" />
                </div>
              ))}
            </div>
            {product.downloadLimit !== null && (
              <p className="text-xs text-muted-foreground">
                Download limit: {product.downloadLimit} per file. Files stay available forever.
              </p>
            )}
          </Card>

          {(product.license || product.requirements) && (
            <Card className="gap-4 p-6">
              {product.requirements && (
                <div>
                  <h3 className="text-sm font-bold tracking-tight">Requirements</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{product.requirements}</p>
                </div>
              )}
              {product.license && (
                <div>
                  <h3 className="text-sm font-bold tracking-tight">License</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{product.license}</p>
                </div>
              )}
            </Card>
          )}

          {/* Reviews */}
          <Card className="gap-5 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-tight">Customer reviews</h2>
              {product.rating.count > 0 && (
                <span className="text-sm text-muted-foreground">
                  {product.rating.avg.toFixed(1)} / 5 from {product.rating.count} review{product.rating.count === 1 ? "" : "s"}
                </span>
              )}
            </div>

            {product.reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">No reviews yet — be the first to review after buying.</p>
            ) : (
              <div className="space-y-4">
                {product.reviews.map((r) => (
                  <div key={r._id} className="rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{r.name}</p>
                      <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                    </div>
                    <StarRating value={r.rating} className="mt-1" />
                    {r.comment && <p className="mt-2 text-sm leading-6 text-muted-foreground">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Add review */}
            <div className="rounded-xl border border-dashed p-4">
              <p className="text-sm font-semibold">Write a review</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Only verified buyers can review — great for keeping reviews honest.
              </p>
              <div className="mt-3 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setReviewRating(n)}
                    className="cursor-pointer"
                    aria-label={`${n} star${n === 1 ? "" : "s"}`}
                  >
                    <Star
                      className={cn(
                        "size-5 transition-colors",
                        n <= reviewRating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
                      )}
                    />
                  </button>
                ))}
              </div>
              <Label className="mt-3 block text-xs font-medium text-muted-foreground">Your review</Label>
              <Input
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="What did you like about it?"
                className="mt-1.5"
              />
              <Button
                size="sm"
                className="mt-3 cursor-pointer"
                onClick={handleSubmitReview}
                disabled={submittingReview}
              >
                Submit review
              </Button>
            </div>
          </Card>
        </div>

        {/* ---------- Sidebar: how payment works ---------- */}
        <div className="space-y-6">
          <Card className="gap-4 p-6">
            <h3 className="flex items-center gap-2 text-base font-bold tracking-tight">
              <ShieldCheck className="size-5 text-primary" /> How payment works
            </h3>
            <ol className="space-y-3 text-sm">
              {[
                "Pay with Bank Transfer, Easypaisa or JazzCash",
                "Upload your payment screenshot + Transaction ID",
                "We verify your payment (usually within hours)",
                "Your download unlocks automatically",
              ].map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {i + 1}
                  </span>
                  <span className="leading-6 text-muted-foreground">{step}</span>
                </li>
              ))}
            </ol>
            <a
              href={whatsappLink(`Hello! I have a question about "${product.name}".`)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 flex items-center justify-center gap-2 rounded-lg border bg-muted/40 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
            >
              <MessageCircle className="size-4 text-emerald-600" /> Need help? WhatsApp us
            </a>
          </Card>

          {product.demoUrl && (
            <Card className="gap-3 p-6">
              <h3 className="text-base font-bold tracking-tight">Preview / demo</h3>
              <a
                href={product.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Open demo preview <ChevronRight className="inline size-3.5" />
              </a>
            </Card>
          )}
        </div>
      </div>

      {/* ---------- Related ---------- */}
      {related && related.length > 0 && (
        <div className="mt-14">
          <h2 className="mb-6 text-xl font-bold tracking-tight">You may also like</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* ---------- Mobile sticky buy bar ---------- */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 p-3 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight">{formatPKR(price)}</p>
            {product.salePrice !== null && (
              <p className="text-xs text-muted-foreground line-through">{formatPKR(product.price)}</p>
            )}
          </div>
          <Button className="flex-1 cursor-pointer" onClick={handleBuyNow}>
            Buy now
          </Button>
        </div>
      </div>
    </div>
  );
}
