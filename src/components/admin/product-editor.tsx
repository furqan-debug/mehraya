"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import { adminSaveProductAction } from "@/server/actions/admin.actions";
import { paisasToPkr, pkrToPaisas } from "@/lib/pakistan";
import type { ProductStatus } from "@/server/db/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface VariantDraft {
  id?: number;
  sku: string;
  title: string;
  pricePkr: string;
  compareAtPkr: string;
  weightGrams: string;
  stockQuantity: string;
  lowStockThreshold: string;
  isActive: boolean;
}

export function ProductEditor({
  categories,
  initial,
}: {
  categories: Array<{ id: number; name: string }>;
  initial?: {
    id: number;
    title: string;
    slug: string;
    subtitle: string | null;
    description: string;
    status: ProductStatus;
    isFeatured: boolean;
    isBestseller: boolean;
    isNewArrival: boolean;
    tags: string[];
    seoTitle: string | null;
    seoDescription: string | null;
    categoryIds: number[];
    images: Array<{ url: string; altText: string; isPrimary: boolean }>;
    variants: Array<{
      id: number;
      sku: string;
      title: string;
      pricePaisas: number;
      compareAtPricePaisas: number | null;
      weightGrams: number;
      stockQuantity: number;
      lowStockThreshold: number;
      isActive: boolean;
    }>;
  };
}) {
  const router = useRouter();
  const [title, setTitle] = React.useState(initial?.title ?? "");
  const [slug, setSlug] = React.useState(initial?.slug ?? "");
  const [subtitle, setSubtitle] = React.useState(initial?.subtitle ?? "");
  const [description, setDescription] = React.useState(
    initial?.description ?? ""
  );
  const [status, setStatus] = React.useState<ProductStatus>(
    initial?.status ?? "active"
  );
  const [isFeatured, setIsFeatured] = React.useState(
    initial?.isFeatured ?? false
  );
  const [isBestseller, setIsBestseller] = React.useState(
    initial?.isBestseller ?? false
  );
  const [isNewArrival, setIsNewArrival] = React.useState(
    initial?.isNewArrival ?? true
  );
  const [tagsText, setTagsText] = React.useState(
    (initial?.tags ?? []).join(", ")
  );
  const [selectedCatIds, setSelectedCatIds] = React.useState<number[]>(
    initial?.categoryIds ?? []
  );
  const [images, setImages] = React.useState<
    Array<{ url: string; altText: string }>
  >(initial?.images ?? []);
  const [variants, setVariants] = React.useState<VariantDraft[]>(
    initial?.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      title: v.title,
      pricePkr: String(paisasToPkr(v.pricePaisas)),
      compareAtPkr: v.compareAtPricePaisas
        ? String(paisasToPkr(v.compareAtPricePaisas))
        : "",
      weightGrams: String(v.weightGrams),
      stockQuantity: String(v.stockQuantity),
      lowStockThreshold: String(v.lowStockThreshold),
      isActive: v.isActive,
    })) ?? [
      {
        sku: "",
        title: "Default",
        pricePkr: "2500",
        compareAtPkr: "",
        weightGrams: "350",
        stockQuantity: "10",
        lowStockThreshold: "5",
        isActive: true,
      },
    ]
  );

  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "products");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setImages((prev) => [...prev, { url: data.url, altText: title || file.name }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload error");
    } finally {
      setUploading(false);
    }
  }

  function toggleCategory(catId: number) {
    setSelectedCatIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  }

  function updateVariant(idx: number, patch: Partial<VariantDraft>) {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, ...patch } : v))
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await adminSaveProductAction({
        id: initial?.id,
        title,
        slug: slug || undefined,
        subtitle: subtitle || null,
        description,
        status,
        isFeatured,
        isBestseller,
        isNewArrival,
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        categoryIds: selectedCatIds,
        images: images.map((img, i) => ({
          url: img.url,
          altText: img.altText || title,
          isPrimary: i === 0,
        })),
        options: [],
        variants: variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          title: v.title,
          optionValues: { Variant: v.title },
          pricePaisas: pkrToPaisas(Number(v.pricePkr) || 0),
          compareAtPricePaisas: v.compareAtPkr
            ? pkrToPaisas(Number(v.compareAtPkr))
            : null,
          weightGrams: Number(v.weightGrams) || 250,
          stockQuantity: Math.max(0, Number(v.stockQuantity) || 0),
          lowStockThreshold: Math.max(0, Number(v.lowStockThreshold) || 5),
          isActive: v.isActive,
        })),
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/admin/products");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Core Info */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-border bg-background p-6 space-y-4">
            <h2 className="text-sm font-semibold">Product Details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="title">Product Title *</Label>
                <Input
                  id="title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Heavyweight Cotton Overshirt"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slug">URL Slug (auto-generated if blank)</Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="heavyweight-cotton-overshirt"
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="subtitle">Subtitle</Label>
                <Input
                  id="subtitle"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Short material or fit summary"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Media */}
          <div className="rounded-xl border border-border bg-background p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Product Images</h2>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            {images.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No images uploaded yet. Upload JPG, PNG, or WebP files.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {images.map((img, i) => (
                  <div
                    key={`${img.url}-${i}`}
                    className="relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-subtle"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.altText}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="absolute right-1.5 top-1.5 rounded bg-background/90 p-1 text-destructive hover:bg-background cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Variants Matrix */}
          <div className="rounded-xl border border-border bg-background p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Variants, Pricing (PKR), SKUs & Inventory
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      sku: "",
                      title: "",
                      pricePkr: prev[0]?.pricePkr || "2500",
                      compareAtPkr: "",
                      weightGrams: "350",
                      stockQuantity: "10",
                      lowStockThreshold: "5",
                      isActive: true,
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Variant
              </Button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-subtle p-4 sm:grid-cols-6"
                >
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Variant Title *</Label>
                    <Input
                      required
                      value={v.title}
                      onChange={(e) =>
                        updateVariant(idx, { title: e.target.value })
                      }
                      placeholder="e.g. Medium / Charcoal"
                      className="h-9 bg-background text-xs"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>SKU *</Label>
                    <Input
                      required
                      value={v.sku}
                      onChange={(e) =>
                        updateVariant(idx, { sku: e.target.value })
                      }
                      placeholder="SKU-001"
                      className="h-9 bg-background font-mono text-xs uppercase"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Price (PKR) *</Label>
                    <Input
                      type="number"
                      required
                      min={0}
                      value={v.pricePkr}
                      onChange={(e) =>
                        updateVariant(idx, { pricePkr: e.target.value })
                      }
                      className="h-9 bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Stock *</Label>
                    <Input
                      type="number"
                      required
                      min={0}
                      value={v.stockQuantity}
                      onChange={(e) =>
                        updateVariant(idx, { stockQuantity: e.target.value })
                      }
                      className="h-9 bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Compare PKR</Label>
                    <Input
                      type="number"
                      min={0}
                      value={v.compareAtPkr}
                      onChange={(e) =>
                        updateVariant(idx, { compareAtPkr: e.target.value })
                      }
                      className="h-9 bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Weight (g)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={v.weightGrams}
                      onChange={(e) =>
                        updateVariant(idx, { weightGrams: e.target.value })
                      }
                      className="h-9 bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Low Alert</Label>
                    <Input
                      type="number"
                      min={0}
                      value={v.lowStockThreshold}
                      onChange={(e) =>
                        updateVariant(idx, {
                          lowStockThreshold: e.target.value,
                        })
                      }
                      className="h-9 bg-background text-xs tabular-nums"
                    />
                  </div>
                  <div className="flex items-end justify-end sm:col-span-3">
                    {variants.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setVariants((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Organization Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-border bg-background p-6 space-y-4">
            <h2 className="text-sm font-semibold">Publishing & Merchandising</h2>
            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <Select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
              >
                <option value="active">Active (Visible on Storefront)</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
            <div className="space-y-2 pt-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                Featured Product
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBestseller}
                  onChange={(e) => setIsBestseller(e.target.checked)}
                />
                Bestseller
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                />
                New Arrival
              </label>
            </div>
            <div className="space-y-1.5 pt-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="cotton, summer, essentials"
              />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background p-6 space-y-3">
            <h2 className="text-sm font-semibold">Categories</h2>
            <div className="space-y-2 text-xs">
              {categories.map((cat) => (
                <label
                  key={cat.id}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedCatIds.includes(cat.id)}
                    onChange={() => toggleCategory(cat.id)}
                  />
                  {cat.name}
                </label>
              ))}
            </div>
          </div>

          <Button type="submit" size="lg" disabled={isPending} className="w-full">
            {isPending
              ? "Saving Product..."
              : initial
                ? "Save Changes"
                : "Create Product"}
          </Button>
        </div>
      </div>
    </form>
  );
}
