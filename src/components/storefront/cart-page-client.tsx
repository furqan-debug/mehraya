"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Tag, Trash2 } from "lucide-react";
import type { HydratedCart } from "@/server/services/cart.service";
import {
  applyCouponAction,
  removeCouponAction,
  updateCartQtyAction,
} from "@/server/actions/cart.actions";
import { formatPKR } from "@/lib/pakistan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CartPageClient({ initialCart }: { initialCart: HydratedCart }) {
  const router = useRouter();
  const [cart, setCart] = React.useState(initialCart);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleQty(variantId: number, qty: number) {
    setError(null);
    startTransition(async () => {
      const res = await updateCartQtyAction(variantId, qty);
      if (res.ok) {
        setCart(res.cart);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  function handleCoupon(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await applyCouponAction(code);
      if (res.ok) {
        setCart(res.cart);
        setCode("");
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  function handleRemoveCoupon() {
    startTransition(async () => {
      const res = await removeCouponAction();
      if (res.ok) {
        setCart(res.cart);
        router.refresh();
      }
    });
  }

  const total = Math.max(0, cart.subtotalPaisas - cart.discountPaisas);

  return (
    <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div className="divide-y divide-[#c5bcb0] border border-[#c5bcb0] bg-[#f2efe9]">
          {cart.items.map((item) => (
            <div key={item.id} className="flex gap-5 p-6">
              <Link
                href={`/products/${item.productSlug}`}
                className="h-28 w-24 shrink-0 overflow-hidden border border-[#c5bcb0] bg-[#eae4dc]"
              >
                {item.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.productTitle}
                    className="h-full w-full object-cover"
                  />
                )}
              </Link>
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="font-serif text-lg text-[#13100c] hover:underline"
                    >
                      {item.productTitle}
                    </Link>
                    <p className="mt-0.5 text-xs uppercase tracking-[0.12em] text-[#6c6052]">
                      {item.variantTitle} · REF: {item.sku}
                    </p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums">
                    {formatPKR(item.lineTotalPaisas)}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="inline-flex items-center border border-[#aba093] bg-[#e7e2db]">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleQty(item.variantId, item.quantity - 1)}
                      className="px-2.5 py-1.5 hover:bg-[#ddd6cc] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-xs font-medium tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isPending || item.quantity >= item.availableStock}
                      onClick={() => handleQty(item.variantId, item.quantity + 1)}
                      className="px-2.5 py-1.5 hover:bg-[#ddd6cc] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleQty(item.variantId, 0)}
                    className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] text-[#6c6052] hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-4">
        <div className="border border-[#c5bcb0] bg-[#f2efe9] p-6 space-y-5">
          <h2 className="font-serif text-lg text-[#13100c]">Order Summary</h2>

          {error && (
            <p className="border border-destructive/30 bg-[#f3e4e2] px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          {cart.discountCode ? (
            <div className="flex items-center justify-between border border-[#aba093] bg-[#e7e2db] px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Tag className="h-3.5 w-3.5 text-[#2f523a]" />
                {cart.discountCode}
              </span>
              <button
                type="button"
                onClick={handleRemoveCoupon}
                className="text-[11px] uppercase tracking-wider text-[#6c6052] hover:text-[#13100c] cursor-pointer"
              >
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleCoupon} className="flex gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Privilege code"
                className="h-9 text-xs uppercase"
              />
              <Button type="submit" variant="outline" size="sm" disabled={isPending} className="h-9">
                Apply
              </Button>
            </form>
          )}

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-[#6c6052]">
              <span className="uppercase tracking-[0.12em]">
                Subtotal ({cart.itemCount} items)
              </span>
              <span className="tabular-nums text-[#13100c]">
                {formatPKR(cart.subtotalPaisas)}
              </span>
            </div>
            {cart.discountPaisas > 0 && (
              <div className="flex justify-between text-[#2f523a]">
                <span className="uppercase tracking-[0.12em]">Privilege</span>
                <span className="tabular-nums">
                  -{formatPKR(cart.discountPaisas)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#6c6052]">
              <span className="uppercase tracking-[0.12em]">Delivery</span>
              <span>Calculated at checkout</span>
            </div>
            <div className="flex justify-between border-t border-[#c5bcb0] pt-3 text-sm font-semibold">
              <span className="uppercase tracking-[0.12em]">Total</span>
              <span className="tabular-nums">{formatPKR(total)}</span>
            </div>
          </div>

          <Button asChild size="lg" className="w-full">
            <Link href="/checkout">Proceed to Checkout →</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
