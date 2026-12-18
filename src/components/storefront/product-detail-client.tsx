"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import {
  addToCartAction,
  toggleWishlistAction,
} from "@/server/actions/cart.actions";
import { formatPKR } from "@/lib/pakistan";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface VariantRow {
  id: number;
  sku: string;
  title: string;
  optionValues: Record<string, string>;
  pricePaisas: number;
  compareAtPricePaisas: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
}

export function ProductDetailClient({
  productId,
  title,
  subtitle,
  description,
  specifications,
  images,
  options,
  variants,
  initialWishlisted,
}: {
  productId: number;
  title: string;
  subtitle: string | null;
  description: string;
  specifications: Record<string, string> | null;
  images: Array<{ id: number; url: string; altText: string }>;
  options: Array<{ id: number; name: string; values: string[] }>;
  variants: VariantRow[];
  initialWishlisted: boolean;
}) {
  const router = useRouter();
  const [activeImgIdx, setActiveImgIdx] = React.useState(0);
  const [selectedVariantId, setSelectedVariantId] = React.useState<number>(
    variants.find((v) => v.stockQuantity > 0)?.id ?? variants[0]?.id ?? 0
  );
  const [quantity, setQuantity] = React.useState(1);
  const [wishlisted, setWishlisted] = React.useState(initialWishlisted);
  const [message, setMessage] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  const outOfStock = !selectedVariant || selectedVariant.stockQuantity <= 0;
  const lowStock =
    selectedVariant &&
    selectedVariant.stockQuantity > 0 &&
    selectedVariant.stockQuantity <= selectedVariant.lowStockThreshold;

  function handleSelectOption(optName: string, optVal: string) {
    if (!selectedVariant) return;
    const nextMap = { ...selectedVariant.optionValues, [optName]: optVal };
    const exact = variants.find((v) =>
      Object.entries(nextMap).every(([k, val]) => v.optionValues[k] === val)
    );
    const partial = variants.find((v) => v.optionValues[optName] === optVal);
    const match = exact ?? partial;
    if (match) {
      setSelectedVariantId(match.id);
      setQuantity(1);
      setMessage(null);
    }
  }

  function handleAdd(goToCheckout = false) {
    if (!selectedVariant || outOfStock) return;
    setMessage(null);
    startTransition(async () => {
      const res = await addToCartAction(selectedVariant.id, quantity);
      if (!res.ok) {
        setMessage({ type: "error", text: res.error });
        return;
      }
      router.refresh();
      if (goToCheckout) {
        router.push("/checkout");
      } else {
        setMessage({
          type: "success",
          text: `Added ${quantity} × ${selectedVariant.title} to your cart.`,
        });
      }
    });
  }

  function handleWishlist() {
    startTransition(async () => {
      const res = await toggleWishlistAction(productId);
      if (!res.ok && "requiresAuth" in res && res.requiresAuth) {
        router.push("/login");
        return;
      }
      if (res.ok) setWishlisted(res.wishlisted);
    });
  }

  const activeImg = images[activeImgIdx] ?? images[0];

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
      {/* Gallery */}
      <div className="lg:col-span-7 space-y-3">
        <div className="aspect-[4/5] w-full overflow-hidden rounded-xl border border-border bg-surface-subtle">
          {activeImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeImg.url}
              alt={activeImg.altText || title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No product image
            </div>
          )}
        </div>
        {images.length > 1 && (
          <div className="grid grid-cols-5 gap-3">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImgIdx(idx)}
                className={cn(
                  "aspect-square overflow-hidden rounded-md border bg-surface-subtle cursor-pointer",
                  idx === activeImgIdx
                    ? "border-primary ring-1 ring-primary"
                    : "border-border opacity-75 hover:opacity-100"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.altText}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Purchase Panel */}
      <div className="lg:col-span-5 space-y-6">
        <div className="space-y-2 border-b border-border pb-6">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
          <div className="flex items-baseline gap-3 pt-2">
            <span className="text-2xl font-semibold tabular-nums">
              {formatPKR(selectedVariant?.pricePaisas ?? 0)}
            </span>
            {selectedVariant?.compareAtPricePaisas &&
              selectedVariant.compareAtPricePaisas >
                selectedVariant.pricePaisas && (
                <span className="text-sm text-muted-foreground line-through tabular-nums">
                  {formatPKR(selectedVariant.compareAtPricePaisas)}
                </span>
              )}
          </div>
          <div className="flex items-center gap-2 pt-1 text-xs">
            {outOfStock ? (
              <Badge variant="destructive">Out of Stock</Badge>
            ) : lowStock ? (
              <Badge variant="warning">
                Low Stock — Only {selectedVariant.stockQuantity} left
              </Badge>
            ) : (
              <Badge variant="success">
                In Stock ({selectedVariant.stockQuantity} available)
              </Badge>
            )}
            {selectedVariant && (
              <span className="font-mono text-muted-foreground">
                SKU: {selectedVariant.sku}
              </span>
            )}
          </div>
        </div>

        {/* Variant Option Selectors */}
        {options.length > 0 ? (
          <div className="space-y-4">
            {options.map((opt) => (
              <div key={opt.id} className="space-y-2">
                <span className="text-xs font-medium text-foreground">
                  {opt.name}:{" "}
                  <span className="text-muted-foreground">
                    {selectedVariant?.optionValues[opt.name] ?? ""}
                  </span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {opt.values.map((val) => {
                    const isSelected =
                      selectedVariant?.optionValues[opt.name] === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleSelectOption(opt.name, val)}
                        className={cn(
                          "rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-muted"
                        )}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : variants.length > 1 ? (
          <div className="space-y-2">
            <span className="text-xs font-medium">Select Variant</span>
            <div className="flex flex-wrap gap-2">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedVariantId(v.id);
                    setQuantity(1);
                  }}
                  className={cn(
                    "rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                    v.id === selectedVariantId
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background hover:bg-muted"
                  )}
                >
                  {v.title}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Quantity + CTA */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-10 items-center rounded-md border border-border">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-medium tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                disabled={
                  outOfStock ||
                  quantity >= (selectedVariant?.stockQuantity ?? 1)
                }
                onClick={() =>
                  setQuantity((q) =>
                    Math.min(selectedVariant?.stockQuantity ?? 1, q + 1)
                  )
                }
                className="px-3 text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <Button
              type="button"
              size="lg"
              disabled={isPending || outOfStock}
              onClick={() => handleAdd(false)}
              className="flex-1"
            >
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? "Out of Stock" : "Add to Cart"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleWishlist}
              aria-label="Save to wishlist"
              className="h-11 w-11"
            >
              <Heart
                className={cn("h-4 w-4", wishlisted && "fill-foreground")}
              />
            </Button>
          </div>

          {!outOfStock && (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={isPending}
              onClick={() => handleAdd(true)}
              className="w-full"
            >
              Buy Now — Express Checkout
            </Button>
          )}

          {message && (
            <div
              className={cn(
                "flex items-center gap-2 rounded-md border px-3 py-2 text-xs",
                message.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              )}
            >
              {message.type === "success" && <Check className="h-3.5 w-3.5" />}
              {message.text}
            </div>
          )}
        </div>

        {/* Pakistan Delivery & Assurance */}
        <div className="rounded-lg border border-border bg-surface-subtle p-4 space-y-2.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2.5 text-foreground">
            <Truck className="h-4 w-4 shrink-0" />
            <span>
              Nationwide delivery across Pakistan (1–2 days Lahore · 2–4 days
              Major Cities). Free shipping above Rs. 5,000.
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              Cash on Delivery (COD) & Bank Transfer / Raast supported.
            </span>
          </div>
        </div>

        {/* Description & Specifications */}
        <div className="space-y-4 border-t border-border pt-6">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Description
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
              {description}
            </p>
          </div>

          {specifications && Object.keys(specifications).length > 0 && (
            <div className="border-t border-border pt-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                Specifications
              </h2>
              <dl className="mt-3 divide-y divide-border text-xs">
                {Object.entries(specifications).map(([key, val]) => (
                  <div key={key} className="flex justify-between py-2 gap-4">
                    <dt className="text-muted-foreground">{key}</dt>
                    <dd className="font-medium text-right text-foreground">
                      {val}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
