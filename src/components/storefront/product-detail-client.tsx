"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import * as Accordion from "@radix-ui/react-accordion";
import {
  Check,
  ChevronDown,
  Gift,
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
          text: `Added ${quantity} × ${selectedVariant.title} to your shopping bag.`,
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
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
      {/* Sticky Gallery */}
      <div className="lg:col-span-7 space-y-3">
        <div className="aspect-[4/5] w-full overflow-hidden border border-[#c5bcb0] bg-[#eae4dc]">
          {activeImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeImg.url}
              alt={activeImg.altText || title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[#6c6052]">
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
                  "aspect-square overflow-hidden border bg-[#eae4dc] cursor-pointer transition-opacity",
                  idx === activeImgIdx
                    ? "border-[#13100c]"
                    : "border-[#c5bcb0] opacity-70 hover:opacity-100"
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

      {/* Atelier Purchase Column */}
      <div className="lg:col-span-5 space-y-7">
        <div className="space-y-3 border-b border-[#c5bcb0] pb-7">
          <p className="luxury-eyebrow text-[#6c6052]">Mehraya Collection</p>
          <h1 className="font-serif text-3xl font-normal leading-tight text-[#13100c] sm:text-4xl">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm font-light leading-relaxed text-[#3e3327]">
              {subtitle}
            </p>
          )}
          <div className="flex items-baseline gap-3 pt-2">
            <span className="text-xl font-medium tracking-wide text-[#13100c] tabular-nums">
              {formatPKR(selectedVariant?.pricePaisas ?? 0)}
            </span>
            {selectedVariant?.compareAtPricePaisas &&
              selectedVariant.compareAtPricePaisas >
                selectedVariant.pricePaisas && (
                <span className="text-sm text-[#6c6052] line-through tabular-nums">
                  {formatPKR(selectedVariant.compareAtPricePaisas)}
                </span>
              )}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            {outOfStock ? (
              <Badge variant="destructive">Currently Unavailable</Badge>
            ) : lowStock ? (
              <Badge variant="warning">
                Limited Edition — {selectedVariant.stockQuantity} remaining
              </Badge>
            ) : (
              <Badge variant="success">Available for Dispatch</Badge>
            )}
            {selectedVariant && (
              <span className="font-mono text-[11px] text-[#6c6052]">
                REF: {selectedVariant.sku}
              </span>
            )}
          </div>
        </div>

        {/* Variant Option Selectors */}
        {options.length > 0 ? (
          <div className="space-y-5">
            {options.map((opt) => (
              <div key={opt.id} className="space-y-2.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#3e3327]">
                  {opt.name}:{" "}
                  <span className="text-[#13100c]">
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
                          "border px-4 py-2 text-xs tracking-wide transition-colors cursor-pointer",
                          isSelected
                            ? "border-[#13100c] bg-[#13100c] text-[#e7e2db]"
                            : "border-[#aba093] bg-[#f2efe9] text-[#13100c] hover:border-[#13100c]"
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
          <div className="space-y-2.5">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#3e3327]">
              Select Edition
            </span>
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
                    "border px-4 py-2 text-xs tracking-wide transition-colors cursor-pointer",
                    v.id === selectedVariantId
                      ? "border-[#13100c] bg-[#13100c] text-[#e7e2db]"
                      : "border-[#aba093] bg-[#f2efe9] hover:border-[#13100c]"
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
            <div className="inline-flex h-12 items-center border border-[#aba093] bg-[#f2efe9]">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 text-[#6c6052] hover:text-[#13100c] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-xs font-medium tabular-nums">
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
                className="px-3.5 text-[#6c6052] hover:text-[#13100c] disabled:opacity-40 cursor-pointer"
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
              {outOfStock ? "Sold Out" : "Add to Bag"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleWishlist}
              aria-label="Save to wishlist"
              className="h-12 w-12"
            >
              <Heart
                className={cn(
                  "h-4 w-4 stroke-[1.5]",
                  wishlisted && "fill-current"
                )}
              />
            </Button>
          </div>

          {!outOfStock && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={isPending}
              onClick={() => handleAdd(true)}
              className="w-full"
            >
              Acquire Now — Direct Checkout
            </Button>
          )}

          {message && (
            <div
              className={cn(
                "flex items-center gap-2 border px-3.5 py-2.5 text-xs",
                message.type === "success"
                  ? "border-[#2f523a]/30 bg-[#e4ece5] text-[#24422e]"
                  : "border-destructive/30 bg-[#f3e4e2] text-destructive"
              )}
            >
              {message.type === "success" && <Check className="h-3.5 w-3.5" />}
              {message.text}
            </div>
          )}
        </div>

        {/* Mehraya Packaging & Delivery Assurances */}
        <div className="border border-[#c5bcb0] bg-[#f2efe9] p-5 space-y-3 text-xs text-[#3e3327]">
          <div className="flex items-start gap-3">
            <Gift className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-[#13100c]" />
            <span>
              Delivered in signature Mehraya embossed rigid packaging—ready for
              gifting and protected for fragile transit.
            </span>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-[#13100c]" />
            <span>
              Nationwide delivery across Pakistan (1–2 days Lahore · 2–4 days
              Major Cities). Complimentary over PKR 7,000.
            </span>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-[#13100c]" />
            <span>
              Cash on Delivery (COD) & Bank Transfer / Raast accepted.
            </span>
          </div>
        </div>

        {/* Editorial Accordion Tabs */}
        <Accordion.Root
          type="multiple"
          defaultValue={["story", "specs"]}
          className="divide-y divide-[#c5bcb0] border-y border-[#c5bcb0]"
        >
          <Accordion.Item value="story">
            <Accordion.Header>
              <Accordion.Trigger className="flex w-full items-center justify-between py-4 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-[#13100c] cursor-pointer group">
                <span>Design Notes & Story</span>
                <ChevronDown className="h-4 w-4 text-[#6c6052] transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className="pb-5 text-xs font-light leading-[1.85] text-[#3e3327] whitespace-pre-line">
              {description}
            </Accordion.Content>
          </Accordion.Item>

          {specifications && Object.keys(specifications).length > 0 && (
            <Accordion.Item value="specs">
              <Accordion.Header>
                <Accordion.Trigger className="flex w-full items-center justify-between py-4 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-[#13100c] cursor-pointer group">
                  <span>Materials, Dimensions & Care</span>
                  <ChevronDown className="h-4 w-4 text-[#6c6052] transition-transform duration-200 group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="pb-5">
                <dl className="divide-y divide-[#c5bcb0]/60 text-xs">
                  {Object.entries(specifications).map(([key, val]) => (
                    <div key={key} className="flex justify-between py-2.5 gap-4">
                      <dt className="text-[#6c6052]">{key}</dt>
                      <dd className="font-medium text-right text-[#13100c]">
                        {val}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Accordion.Content>
            </Accordion.Item>
          )}

          <Accordion.Item value="shipping">
            <Accordion.Header>
              <Accordion.Trigger className="flex w-full items-center justify-between py-4 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-[#13100c] cursor-pointer group">
                <span>Shipping & Returns Policy</span>
                <ChevronDown className="h-4 w-4 text-[#6c6052] transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className="pb-5 text-xs font-light leading-[1.85] text-[#3e3327]">
              Every piece is inspected prior to dispatch and double-cushioned
              for nationwide courier transit across Pakistan. Enjoy 7-day easy
              returns or exchanges on unused items in original Mehraya
              packaging.
            </Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
      </div>
    </div>
  );
}
