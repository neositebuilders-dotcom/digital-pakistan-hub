import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductImage } from "@/components/store/ProductImage";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatPKR } from "@/lib/format";
import { ExternalLink, Loader2, Pencil, Plus, Search, Trash2, Zap } from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

export default function AdminProducts() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const products = useQuery(api.products.listAdmin, { search: debounced || undefined });
  const updateProduct = useMutation(api.products.update);
  const removeProduct = useMutation(api.products.remove);
  const navigate = useNavigate();

  if (!products) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading products…
      </div>
    );
  }

  const toggle = async (id: string, patch: { isPublished?: boolean; featured?: boolean; bestseller?: boolean }) => {
    try {
      await updateProduct({ id: id as never, ...patch });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    }
  };

  const remove = async (id: string, name: string) => {
    try {
      await removeProduct({ id: id as never });
      toast.success(`Deleted "${name}"`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {products.length} product{products.length === 1 ? "" : "s"} · upload files, set prices, publish.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTimeout(() => setDebounced(e.target.value), 300);
              }}
              placeholder="Search products…"
              className="w-56 pl-9"
            />
          </div>
          <Button className="cursor-pointer" onClick={() => navigate("/admin/products/new")}>
            <Plus className="size-4" /> Add product
          </Button>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-20 text-center">
          <p className="text-sm text-muted-foreground">No products yet.</p>
          <Button className="cursor-pointer" onClick={() => navigate("/admin/products/new")}>
            <Plus className="size-4" /> Add your first product
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Flags</th>
                  <th className="px-4 py-3 font-semibold">Published</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProductImage src={p.thumbnailUrl} alt={p.name} className="h-11 w-14 shrink-0 rounded-md" fallbackText={p.name.charAt(0)} />
                        <div className="min-w-0">
                          <p className="max-w-60 truncate font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.categoryName || "Uncategorized"} · {p.format || "—"} · {p.files?.length ?? 0} files
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{formatPKR(p.salePrice && p.salePrice < p.price ? p.salePrice : p.price)}</p>
                      {p.salePrice && p.salePrice < p.price && (
                        <p className="text-xs text-muted-foreground line-through">{formatPKR(p.price)}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {p.featured && <Badge variant="secondary">Featured</Badge>}
                        {p.bestseller && (
                          <Badge className="bg-amber-500 text-white hover:bg-amber-500">
                            <Zap className="size-3" /> Best
                          </Badge>
                        )}
                        {!p.featured && !p.bestseller && <span className="text-xs text-muted-foreground">—</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Switch
                        checked={p.isPublished}
                        onCheckedChange={(v) => toggle(p._id, { isPublished: v })}
                        className="cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon-sm" className="cursor-pointer" asChild>
                          <Link to={`/store/${p.slug}`} target="_blank" aria-label="View on store">
                            <ExternalLink className="size-4" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="icon-sm" className="cursor-pointer" onClick={() => navigate(`/admin/products/${p._id}`)} aria-label="Edit">
                          <Pencil className="size-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon-sm" className="cursor-pointer text-destructive" aria-label="Delete">
                              <Trash2 className="size-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete “{p.name}”?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This permanently removes the product and its uploaded files. Past orders are kept for
                                records.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
                              <AlertDialogAction className="cursor-pointer bg-destructive text-white" onClick={() => remove(p._id, p.name)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </td>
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
