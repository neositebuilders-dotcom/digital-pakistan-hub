import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, PackageSearch, Search, SlidersHorizontal, X } from "lucide-react";
import { useQuery } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ProductCard } from "@/components/store/ProductCard";
import { cn } from "@/lib/utils";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "popular", label: "Most popular" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "discount", label: "Biggest discount" },
];

const PRICE_RANGES = [
  { value: "", label: "Any price" },
  { value: "0-500", label: "Under Rs 500" },
  { value: "500-1000", label: "Rs 500 – 1,000" },
  { value: "1000-2500", label: "Rs 1,000 – 2,500" },
  { value: "2500-1000000", label: "Rs 2,500+" },
];

export default function Store() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category") ?? "";
  const q = searchParams.get("q") ?? "";
  const sort = searchParams.get("sort") ?? "newest";
  const range = searchParams.get("price") ?? "";
  const [searchInput, setSearchInput] = useState(q);
  const [visibleCount, setVisibleCount] = useState(12);

  const [minPrice, maxPrice] = useMemo(() => {
    if (!range) return [undefined, undefined] as const;
    const [a, b] = range.split("-").map(Number);
    return [a, b] as const;
  }, [range]);

  const result = useQuery(api.products.list, {
    categorySlug: category || undefined,
    search: q || undefined,
    minPrice,
    maxPrice,
    sort,
    limit: 60,
  });

  useEffect(() => {
    setVisibleCount(12);
  }, [category, q, sort, range]);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const categories = result?.categories ?? [];
  const items = result?.items ?? [];
  const shown = items.slice(0, visibleCount);

  const hasFilters = category || q || range || sort !== "newest";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          {category ? categories.find((c) => c.slug === category)?.name ?? "Category" : "All products"}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {result ? `${result.total} habit-building product${result.total === 1 ? "" : "s"} — pay with Bank Transfer, Easypaisa or JazzCash` : "Loading products…"}
        </p>
      </div>

      {/* Search + filters */}
      <div className="mb-6 flex flex-col gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setParam("q", searchInput.trim());
          }}
          className="relative"
        >
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search trackers, planners, ebooks…"
            className="pl-9 pr-16"
          />
          {searchInput && (
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
              onClick={() => {
                setSearchInput("");
                setParam("q", "");
              }}
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setParam("category", "")}
            className={cn(
              "cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
              !category ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
            )}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              onClick={() => setParam("category", category === c.slug ? "" : c.slug)}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                category === c.slug
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card hover:bg-accent",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
            <SlidersHorizontal className="size-4" /> Filters:
          </div>
          <Select value={range} onValueChange={(v) => setParam("price", v)}>
            <SelectTrigger className="h-9 w-44 cursor-pointer">
              <SelectValue placeholder="Any price" />
            </SelectTrigger>
            <SelectContent>
              {PRICE_RANGES.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
            <SelectTrigger className="h-9 w-48 cursor-pointer">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="sm" className="cursor-pointer text-muted-foreground" onClick={() => setSearchParams({})}>
              <X className="size-3.5" /> Clear all
            </Button>
          )}
        </div>
      </div>

      {/* Grid */}
      {result === undefined ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading products…
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-24 text-center">
          <PackageSearch className="size-10 text-muted-foreground/50" />
          <p className="text-base font-semibold">No products found</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Try a different search term or clear the filters to see everything.
          </p>
          <Button variant="outline" className="mt-2 cursor-pointer" onClick={() => setSearchParams({})}>
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
          {items.length > visibleCount && (
            <div className="mt-10 text-center">
              <Button variant="outline" className="cursor-pointer" onClick={() => setVisibleCount((n) => n + 12)}>
                Load more products ({items.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
