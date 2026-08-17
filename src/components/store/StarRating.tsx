import { Star, StarHalf } from "lucide-react";
import { cn } from "@/lib/utils";

export function StarRating({
  value,
  count,
  className,
}: {
  value: number;
  count?: number;
  className?: string;
}) {
  const full = Math.floor(value);
  const half = value - full >= 0.4;
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((i) => {
        if (i <= full) return <Star key={i} className="size-3.5 fill-amber-400 text-amber-400" />;
        if (half && i === full + 1)
          return <StarHalf key={i} className="size-3.5 fill-amber-400 text-amber-400" />;
        return <Star key={i} className="size-3.5 text-muted-foreground/30" />;
      })}
      {typeof count === "number" && count > 0 && (
        <span className="ml-1 text-xs text-muted-foreground">({count})</span>
      )}
    </span>
  );
}
