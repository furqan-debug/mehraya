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
import { Badge } from "@/components/ui/badge";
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
        className="relative aspect-[4/5] w-full overflow-hidden rounded-lg border border-border bg-surface-subtle"
      >
        {product.primaryImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.primaryImageUrl}
            alt={product.primaryImageAlt}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            No image
          </div>
        )}

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {outOfStock ? (
            <Badge variant="secondary">Out of stock</Badge>
          ) : product.isNewArrival ? (
            <Badge variant="default">New</Badge>
          ) : product.isBestseller ? (
            <Badge variant="outline" className="bg-background/90">
              Bestseller
            </Badge>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label="Toggle wishlist"
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background/90 text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
        >
          <Heart
            className={cn(
              "h-4 w-4",
              wishlisted && "fill-foreground text-foreground"
            )}
          />
        </button>

        {!outOfStock && product.defaultVariantId && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleQuickAdd}
            className="absolute inset-x-3 bottom-3 flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary/95 text-xs font-medium text-primary-foreground opacity-0 shadow-sm transition-all group-hover:opacity-100 focus:opacity-100 cursor-pointer"
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5" /> Added to Cart
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> Quick Add
              </>
            )}
          </button>
        )}
      </Link>

      <div className="mt-3 flex flex-1 flex-col justify-between space-y-1">
        <div>
          {product.categoryNames[0] && (
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {product.categoryNames[0]}
            </p>
          )}
          <Link
            href={`/products/${product.slug}`}
            className="mt-0.5 block text-sm font-medium text-foreground hover:underline"
          >
            {product.title}
          </Link>
        </div>
        <div className="flex items-baseline gap-2 pt-1">
          <span className="text-sm font-semibold tabular-nums">
            {formatPKR(product.basePricePaisas)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-muted-foreground line-through tabular-nums">
              {formatPKR(product.compareAtPricePaisas)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
