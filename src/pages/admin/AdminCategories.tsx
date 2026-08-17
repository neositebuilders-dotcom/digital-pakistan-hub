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
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";

export default function AdminCategories() {
  const categories = useQuery(api.categories.listAll);
  const create = useMutation(api.categories.create);
  const update = useMutation(api.categories.update);
  const remove = useMutation(api.categories.remove);
  const reorder = useMutation(api.categories.reorder);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  if (!categories) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading categories…
      </div>
    );
  }

  const handleCreate = async () => {
    if (!name.trim()) return toast.error("Category name is required");
    setSaving(true);
    try {
      await create({ name: name.trim(), description, icon: "" });
      toast.success("Category created");
      setOpen(false);
      setName("");
      setDescription("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create category");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organise your store — create, hide, reorder and delete categories.
          </p>
        </div>
        <Button className="cursor-pointer" onClick={() => setOpen(true)}>
          <Plus className="size-4" /> Add category
        </Button>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-xl border border-dashed py-20 text-center text-sm text-muted-foreground">
          No categories yet — add your first one.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c, i) => (
            <Card key={c._id} className={`gap-4 p-5 ${c.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{c.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{c.description || "—"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="cursor-pointer"
                    disabled={i === 0}
                    onClick={() => reorder({ id: c._id, direction: "up" })}
                    aria-label="Move up"
                  >
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="cursor-pointer"
                    disabled={i === categories.length - 1}
                    onClick={() => reorder({ id: c._id, direction: "down" })}
                    aria-label="Move down"
                  >
                    ↓
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between border-t pt-3">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={c.isActive}
                    onCheckedChange={(v) => update({ id: c._id, isActive: v }).catch(() => {})}
                    className="cursor-pointer"
                  />
                  <Badge variant={c.isActive ? "secondary" : "outline"}>
                    {c.isActive ? "Visible" : "Hidden"}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="cursor-pointer text-destructive"
                  onClick={async () => {
                    try {
                      await remove({ id: c._id });
                      toast.success("Category deleted");
                    } catch (error) {
                      toast.error(error instanceof Error ? error.message : "Delete failed");
                    }
                  }}
                  aria-label="Delete category"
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
            <DialogTitle>Add category</DialogTitle>
            <DialogDescription>Shown in the store navigation and on product cards.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Name *</Label>
              <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ebooks" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Input
                id="cat-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description (optional)"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="cursor-pointer" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button className="cursor-pointer" onClick={handleCreate} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />} Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
