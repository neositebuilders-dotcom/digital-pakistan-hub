import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { formatPKR } from "@/lib/format";
import type { StoreProduct } from "@/lib/types";
import { ShoppingCart, Zap } from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router";
import { ProductImage } from "./ProductImage";
import { StarRating } from "./StarRating";

export function ProductCard({ product }: { product: StoreProduct }) {
  const { addItem } = useCart();
  const navigate = useNavigate();
  const price = product.salePrice ?? product.price;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      price,
      salePrice: product.salePrice,
      thumbnailUrl: product.thumbnailUrl,
      format: product.format,
    });
    toast.success("Added to cart", {
      description: product.name,
      action: { label: "View cart", onClick: () => navigate("/cart") },
    });
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      productId: product._id,
      slug: product.slug,
      name: product.name,
      price,
      salePrice: product.salePrice,
      thumbnailUrl: product.thumbnailUrl,
      format: product.format,
    });
    navigate("/checkout");
  };

  return (
    <Link
      to={`/store/${product.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <ProductImage
          src={product.thumbnailUrl}
          alt={product.name}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {product.discountPercent !== null && product.discountPercent > 0 && (
            <Badge className="bg-destructive text-white hover:bg-destructive">
              -{product.discountPercent}%
            </Badge>
          )}
          {product.bestseller && (
            <Badge className="bg-amber-500 text-white hover:bg-amber-500">
              <Zap className="size-3" /> Bestseller
            </Badge>
          )}
          {product.featured && !product.bestseller && (
            <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Featured</Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {product.categoryName && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
            {product.categoryName}
          </p>
        )}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug tracking-tight">
          {product.name}
        </h3>
        {product.rating.count > 0 && (
          <StarRating value={product.rating.avg} count={product.rating.count} />
        )}
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <span className="text-base font-bold tracking-tight">{formatPKR(price)}</span>
          {product.salePrice !== null && (
            <span className="text-xs text-muted-foreground line-through">
              {formatPKR(product.price)}
            </span>
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <Button
            size="sm"
            className="flex-1 cursor-pointer"
            onClick={handleBuyNow}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleBuyNow(e as unknown as React.MouseEvent);
            }}
          >
            Buy now
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="size-8 shrink-0 cursor-pointer"
            aria-label={`Add ${product.name} to cart`}
            onClick={handleAddToCart}
          >
            <ShoppingCart className="size-4" />
          </Button>
        </div>
      </div>
    </Link>
  );
}
