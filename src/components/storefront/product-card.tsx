"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Heart, Plus } from "lucide-react";
import type { StorefrontProductCard } from "@/server/services/catalog.service";
import {
  addToCartAction,
  toggleWishlistAction,
} from "@/server/actions/cart.actions";
import { formatPKR } from "@/lib/pakistan";
import { cn } from "@/lib/utils";

export function ProductCard({
  product,
  initialWishlisted = false,
}: {
  product: StorefrontProductCard;
  initialWishlisted?: boolean;
}) {
  const router = useRouter();
  const [wishlisted, setWishlisted] = React.useState(initialWishlisted);
  const [added, setAdded] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const outOfStock = product.totalStock <= 0;
  const hasDiscount =
    product.compareAtPricePaisas !== null &&
    product.compareAtPricePaisas > product.basePricePaisas;

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!product.defaultVariantId || outOfStock) return;
    startTransition(async () => {
      const res = await addToCartAction(product.defaultVariantId!, 1);
      if (res.ok) {
        setAdded(true);
        setTimeout(() => setAdded(false), 1800);
        router.refresh();
      }
    });
  }

  function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    startTransition(async () => {
      const res = await toggleWishlistAction(product.id);
      if (!res.ok && "requiresAuth" in res && res.requiresAuth) {
        router.push("/login");
        return;
      }
      if (res.ok) {
        setWishlisted(res.wishlisted);
      }
    });
  }

  return (
    <div className="group flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[2px] border border-[#c5bcb0]/70 bg-[#eae4dc]"
      >
        {product.primaryImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.primaryImageUrl}
            alt={product.primaryImageAlt}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-[#6c6052]">
            No image
          </div>
        )}

        {/* Restrained Top-Left Editorial Status Tag */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {outOfStock ? (
            <span className="bg-[#13100c]/85 px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-[#e7e2db]">
              Sold Out
            </span>
          ) : product.isNewArrival ? (
            <span className="bg-[#f2efe9]/90 px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-[#13100c]">
              New
            </span>
          ) : null}
        </div>

        {/* Slide 12 Minimalist Top-Right Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label="Toggle wishlist"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#f2efe9]/75 text-[#3e3327] backdrop-blur-[2px] transition-colors hover:bg-[#f2efe9] hover:text-[#13100c] cursor-pointer"
        >
          <Heart
            className={cn(
              "h-4 w-4 stroke-[1.5]",
              wishlisted && "fill-[#13100c] text-[#13100c]"
            )}
          />
        </button>

        {/* Whisper-Quiet Deep Espresso Hover Bar */}
        {!outOfStock && product.defaultVariantId && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleQuickAdd}
            className="absolute inset-x-0 bottom-0 flex h-10 items-center justify-center gap-1.5 bg-[#13100c]/92 text-[10px] font-medium uppercase tracking-[0.2em] text-[#e7e2db] opacity-0 transition-all duration-200 group-hover:opacity-100 focus:opacity-100 hover:bg-[#3e3327] cursor-pointer"
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5" /> Added to Bag
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> Add to Bag
              </>
            )}
          </button>
        )}
      </Link>

      <div className="mt-3.5 flex flex-1 flex-col justify-between space-y-1">
        <div>
          {product.categoryNames[0] && (
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#6c6052]">
              {product.categoryNames[0]}
            </p>
          )}
          <Link
            href={`/products/${product.slug}`}
            className="mt-0.5 block font-serif text-[15px] leading-snug text-[#13100c] transition-colors hover:text-[#3e3327]"
          >
            {product.title}
          </Link>
        </div>

        <div className="flex items-baseline gap-2.5 pt-0.5">
          <span className="text-xs font-medium tracking-[0.06em] text-[#13100c] tabular-nums">
            {formatPKR(product.basePricePaisas)}
          </span>
          {hasDiscount && (
            <span className="text-[11px] text-[#6c6052] line-through tabular-nums">
              {formatPKR(product.compareAtPricePaisas)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
