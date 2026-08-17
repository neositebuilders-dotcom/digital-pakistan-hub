import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, FileDown, Loader2, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { uploadFile } from "@/lib/upload";
import { formatBytes } from "@/lib/format";

interface FormFile {
  name: string;
  storageId: string;
  size: number;
  format?: string;
}

interface GalleryImage {
  storageId?: string;
  url?: string;
}

export default function AdminProductForm() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id;
  const navigate = useNavigate();

  const product = useQuery(api.products.getAdmin, isNew ? "skip" : { id: id as never });
  const categories = useQuery(api.categories.listAll);
  const createProduct = useMutation(api.products.create);
  const updateProduct = useMutation(api.products.update);
  const generateUploadUrl = useMutation(api.files.generateUploadUrl);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [tags, setTags] = useState("");
  const [format, setFormat] = useState("");
  const [downloadLimit, setDownloadLimit] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [license, setLicense] = useState("");
  const [requirements, setRequirements] = useState("");
  const [featuresText, setFeaturesText] = useState("");
  const [includedText, setIncludedText] = useState("");
  const [featured, setFeatured] = useState(false);
  const [bestseller, setBestseller] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [purchaseOnce, setPurchaseOnce] = useState(true);

  const [thumbnailUrl, setThumbnailUrl] = useState<string>(""); // external URL if provided
  const [thumbnailStorage, setThumbnailStorage] = useState<string>(""); // uploaded storage id
  const [thumbnailPreview, setThumbnailPreview] = useState<string>(""); // displayable url
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [files, setFiles] = useState<FormFile[]>([]);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const thumbRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    if (product) {
      setName(product.name);
      setCategoryId(product.categoryId ?? "");
      setShortDescription(product.shortDescription ?? "");
      setDescription(product.description ?? "");
      setPrice(String(product.price));
      setSalePrice(product.salePrice ? String(product.salePrice) : "");
      setTags((product.tags ?? []).join(", "));
      setFormat(product.format ?? "");
      setDownloadLimit(product.downloadLimit !== null && product.downloadLimit !== undefined ? String(product.downloadLimit) : "");
      setDemoUrl(product.demoUrl ?? "");
      setLicense(product.license ?? "");
      setRequirements(product.requirements ?? "");
      setFeaturesText((product.features ?? []).join("\n"));
      setIncludedText((product.whatsIncluded ?? []).join("\n"));
      setFeatured(product.featured);
      setBestseller(product.bestseller);
      setIsPublished(product.isPublished);
      setPurchaseOnce(product.purchaseOnce ?? true);
      setThumbnailUrl(product.thumbnail?.url ?? "");
      setThumbnailStorage(product.thumbnail?.storageId ?? "");
      setThumbnailPreview(product.thumbnailUrl ?? "");
      setGallery(product.gallery ?? []);
      setFiles(product.files ?? []);
    }
  }, [product]);

  const splitLines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

  const doUpload = async (file: File, kind: "file" | "thumb" | "gallery") => {
    setUploading(file.name);
    try {
      const storageId = await uploadFile(file, generateUploadUrl);
      if (kind === "file") {
        setFiles((prev) => [
          ...prev,
          { name: file.name, storageId, size: file.size, format: file.name.split(".").pop()?.toUpperCase() },
        ]);
      } else if (kind === "thumb") {
        setThumbnailStorage(storageId);
        setThumbnailUrl("");
        const url = URL.createObjectURL(file);
        previewUrls.current.set(storageId, url);
        setThumbnailPreview(url);
      } else {
        const url = URL.createObjectURL(file);
        previewUrls.current.set(storageId, url);
        setGallery((prev) => [...prev, { storageId }]);
      }
      toast.success(kind === "file" ? "File uploaded" : kind === "thumb" ? "Thumbnail uploaded" : "Image added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!name.trim()) return toast.error("Product name is required");
    const priceNum = Number(price);
    if (!priceNum || priceNum <= 0) return toast.error("Enter a valid price");

    const saleNum = salePrice ? Number(salePrice) : undefined;
    if (saleNum !== undefined && (isNaN(saleNum) || saleNum <= 0 || saleNum >= priceNum)) {
      return toast.error("Sale price must be lower than the regular price");
    }

    const payload = {
      name: name.trim(),
      categoryId: categoryId ? (categoryId as never) : null,
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      price: priceNum,
      salePrice: saleNum ?? null,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      format: format.trim(),
      fileSize: "",
      downloadLimit: downloadLimit ? Number(downloadLimit) : null,
      demoUrl: demoUrl.trim() || undefined,
      license: license.trim(),
      requirements: requirements.trim(),
      features: splitLines(featuresText),
      whatsIncluded: splitLines(includedText),
      featured,
      bestseller,
      isPublished,
      purchaseOnce,
      thumbnail: thumbnailStorage ? { storageId: thumbnailStorage } : thumbnailUrl ? { url: thumbnailUrl } : null,
      gallery,
      files,
    };

    setSaving(true);
    try {
      if (isNew) {
        const result = await createProduct(payload as never);
        toast.success("Product created!");
        navigate(`/admin/products/${result.id}`);
      } else {
        await updateProduct({ id: id as never, ...payload } as never);
        toast.success("Product saved");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (!isNew && !product) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading product…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/products" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Back to products
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">{isNew ? "Add product" : `Edit: ${product?.name}`}</h1>
        </div>
        <Button className="cursor-pointer" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save product
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* Basics */}
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Basics</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Product name *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Premium Business Plan Template Pack" />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={categoryId || "none"} onValueChange={(v) => setCategoryId(v === "none" ? "" : v)}>
                  <SelectTrigger className="cursor-pointer"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Uncategorized</SelectItem>
                    {(categories ?? []).map((c) => (
                      <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Tags (comma separated)</Label>
                <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="business, templates, startup" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Short description</Label>
                <Input value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} placeholder="One or two lines for cards" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Full description</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={7} placeholder="Sell the product — benefits, what it does, who it's for. Blank line = new paragraph." />
              </div>
            </div>
          </Card>

          {/* Pricing */}
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Pricing (PKR)</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Regular price *</Label>
                <Input type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="1499" />
              </div>
              <div className="space-y-1.5">
                <Label>Sale price</Label>
                <Input type="number" min="1" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="999" />
              </div>
              <div className="space-y-1.5">
                <Label>Download limit / file</Label>
                <Input type="number" min="1" value={downloadLimit} onChange={(e) => setDownloadLimit(e.target.value)} placeholder="5 (blank = unlimited)" />
              </div>
            </div>
          </Card>

          {/* Product files */}
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Digital files (what customers download)</h2>
            <div className="space-y-2">
              {files.map((f, i) => (
                <div key={`${f.storageId}-${i}`} className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-3">
                  <FileDown className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{f.name}</p>
                    <p className="text-xs text-muted-foreground">{f.format ?? "File"} · {formatBytes(f.size)}</p>
                  </div>
                  <Button variant="ghost" size="icon-sm" className="cursor-pointer text-destructive" onClick={() => removeFile(i)} aria-label="Remove file">
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              {uploading === null && (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed py-6 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                >
                  <Upload className="size-4" /> Upload a file (PDF, ZIP, XLSX, FIG, images…)
                </button>
              )}
              {uploading !== null && (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed py-6 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Uploading {uploading}…
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) doUpload(f, "file");
                  e.target.value = "";
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Format and file size shown on the product page are computed from the first file automatically.
            </p>
          </Card>

          {/* Media */}
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Images</h2>
            <div className="space-y-1.5">
              <Label>Thumbnail</Label>
              {thumbnailStorage || thumbnailUrl ? (
                <div className="flex items-center gap-4 rounded-xl border p-3">
                  <img src={thumbnailPreview || thumbnailUrl} alt="Thumbnail" className="h-20 w-24 rounded-lg object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{thumbnailStorage ? "Uploaded image" : thumbnailUrl}</p>
                    <div className="mt-1.5 flex gap-2">
                      <Button size="sm" variant="outline" className="cursor-pointer" onClick={() => thumbRef.current?.click()}>
                        Replace
                      </Button>
                      <Button size="sm" variant="ghost" className="cursor-pointer text-destructive" onClick={() => { setThumbnailStorage(""); setThumbnailUrl(""); setThumbnailPreview(""); }}>
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={() => thumbRef.current?.click()}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed py-6 text-sm font-medium text-muted-foreground hover:border-primary/50"
                  >
                    <Upload className="size-4" /> Upload thumbnail
                  </button>
                  <Input value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} placeholder="…or paste an image URL" />
                </div>
              )}
              <input ref={thumbRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) doUpload(f, "thumb");
                e.target.value = "";
              }} />
            </div>

            <div className="space-y-1.5">
              <Label>Gallery (preview images)</Label>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {gallery.map((g, i) => (
                  <div key={i} className="group relative overflow-hidden rounded-lg border">
                    <img
                      src={g.storageId ? previewUrls.current.get(g.storageId) ?? "" : g.url}
                      alt={`Gallery ${i + 1}`}
                      className="h-24 w-full object-cover"
                      onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                    />
                    <button
                      onClick={() => setGallery((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute right-1 top-1 cursor-pointer rounded-full bg-black/60 p-1 text-white"
                      aria-label="Remove image"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => galleryRef.current?.click()}
                  className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-muted-foreground hover:border-primary/50"
                >
                  {uploading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  <span className="text-xs">Add</span>
                </button>
              </div>
              <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                files.forEach((f, i) => setTimeout(() => doUpload(f, "gallery"), i * 200));
                e.target.value = "";
              }} />
            </div>
          </Card>

          {/* Sales copy */}
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Sales copy & details</h2>
            <div className="grid gap-4">
              <div className="space-y-1.5">
                <Label>Features (one per line)</Label>
                <Textarea value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} rows={4} placeholder={"Editable in Word & Excel\nFree updates forever"} />
              </div>
              <div className="space-y-1.5">
                <Label>What's included (one per line)</Label>
                <Textarea value={includedText} onChange={(e) => setIncludedText(e.target.value)} rows={4} placeholder={"Business plan template\nFinancial model"} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Format label</Label>
                  <Input value={format} onChange={(e) => setFormat(e.target.value)} placeholder="PDF / ZIP" />
                </div>
                <div className="space-y-1.5">
                  <Label>Demo / preview URL</Label>
                  <Input value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} placeholder="https://…" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>License</Label>
                  <Textarea value={license} onChange={(e) => setLicense(e.target.value)} rows={2} placeholder="For personal and commercial use. Resale not permitted." />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Requirements</Label>
                  <Input value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder="A device that can open the file formats listed above" />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right column: flags + save */}
        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Card className="gap-5 p-6">
            <h2 className="text-base font-bold tracking-tight">Visibility & flags</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Published</p>
                  <p className="text-xs text-muted-foreground">Visible in the store</p>
                </div>
                <Switch checked={isPublished} onCheckedChange={setIsPublished} className="cursor-pointer" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Featured</p>
                  <p className="text-xs text-muted-foreground">Shown on the homepage</p>
                </div>
                <Switch checked={featured} onCheckedChange={setFeatured} className="cursor-pointer" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Bestseller</p>
                  <p className="text-xs text-muted-foreground">Badge + best sellers section</p>
                </div>
                <Switch checked={bestseller} onCheckedChange={setBestseller} className="cursor-pointer" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">One-time purchase</p>
                  <p className="text-xs text-muted-foreground">Prevent duplicate orders</p>
                </div>
                <Switch checked={purchaseOnce} onCheckedChange={setPurchaseOnce} className="cursor-pointer" />
              </div>
            </div>
          </Card>

          {!isNew && product && (
            <Card className="gap-3 p-6">
              <h2 className="text-base font-bold tracking-tight">Preview</h2>
              <Button variant="outline" className="w-full cursor-pointer" asChild>
                <Link to={`/store/${product.slug}`} target="_blank">
                  View store page ↗
                </Link>
              </Button>
            </Card>
          )}

          <Button size="lg" className="w-full cursor-pointer" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save product
          </Button>
        </div>
      </div>
    </div>
  );
}
