"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import type { HydratedCart } from "@/server/services/cart.service";
import {
  applyCouponAction,
  removeCouponAction,
  updateCartQtyAction,
} from "@/server/actions/cart.actions";
import { formatPKR, pkrToPaisas } from "@/lib/pakistan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CartSheet({
  initialCart,
  freeShippingThresholdPkr = 7000,
}: {
  initialCart: HydratedCart;
  freeShippingThresholdPkr?: number;
}) {
  const [open, setOpen] = React.useState(false);
  const [cart, setCart] = React.useState<HydratedCart>(initialCart);
  const [couponInput, setCouponInput] = React.useState("");
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setCart(initialCart);
  }, [initialCart]);

  function handleQty(variantId: number, nextQty: number) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateCartQtyAction(variantId, nextQty);
      if (res.ok) {
        setCart(res.cart);
      } else {
        setFeedback(res.error);
      }
    });
  }

  function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await applyCouponAction(couponInput);
      if (res.ok) {
        setCart(res.cart);
        setCouponInput("");
      } else {
        setFeedback(res.error);
      }
    });
  }

  function handleRemoveCoupon() {
    setFeedback(null);
    startTransition(async () => {
      const res = await removeCouponAction();
      if (res.ok) setCart(res.cart);
    });
  }

  const netSubtotal = Math.max(0, cart.subtotalPaisas - cart.discountPaisas);
  const thresholdPaisas = pkrToPaisas(freeShippingThresholdPkr);
  const remainingForFree = Math.max(0, thresholdPaisas - netSubtotal);
  const progressPct = Math.min(
    100,
    Math.round((netSubtotal / Math.max(1, thresholdPaisas)) * 100)
  );

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open shopping bag"
          className="inline-flex h-9 items-center gap-1.5 px-1.5 text-xs font-normal text-[#13100c] transition-opacity hover:opacity-65 cursor-pointer"
        >
          <ShoppingBag className="h-[18px] w-[18px] stroke-[1.5]" />
          <span className="text-[11px] tracking-wider tabular-nums text-[#3e3327]">
            ({cart.itemCount})
          </span>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#13100c]/45 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[#aba093] bg-[#e7e2db] text-[#13100c] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#c5bcb0] px-6 py-5">
            <Dialog.Title className="font-serif text-lg tracking-tight">
              Shopping Bag{" "}
              <span className="font-sans text-xs font-normal text-[#6c6052]">
                ({cart.itemCount})
              </span>
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close bag"
                className="p-1.5 text-[#6c6052] hover:text-[#13100c] cursor-pointer"
              >
                <X className="h-4 w-4 stroke-[1.5]" />
              </button>
            </Dialog.Close>
          </div>

          {cart.items.length > 0 && (
            <div className="border-b border-[#c5bcb0] bg-[#dfd9cf] px-6 py-3">
              <p className="text-[11px] tracking-wide text-[#3e3327]">
                {remainingForFree === 0 || cart.freeShippingByCoupon ? (
                  <span className="font-medium text-[#13100c]">
                    Complimentary nationwide delivery unlocked.
                  </span>
                ) : (
                  <>
                    Add{" "}
                    <span className="font-semibold tabular-nums text-[#13100c]">
                      {formatPKR(remainingForFree)}
                    </span>{" "}
                    more for complimentary nationwide shipping.
                  </>
                )}
              </p>
              <div className="mt-2 h-[2px] w-full bg-[#c5bcb0]">
                <div
                  style={{
                    width: `${cart.freeShippingByCoupon ? 100 : progressPct}%`,
                  }}
                  className="h-full bg-[#13100c] transition-all duration-300"
                />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {cart.items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-14 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center border border-[#aba093] bg-[#f2efe9] text-[#6c6052]">
                  <ShoppingBag className="h-5 w-5 stroke-[1.4]" />
                </div>
                <p className="font-serif text-lg">Your bag is currently empty</p>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#6c6052]">
                  Explore curated candles, ceramic vessels, textiles, and
                  sculptural accents crafted for timeless living.
                </p>
                <Dialog.Close asChild>
                  <Button asChild variant="default" className="mt-6">
                    <Link href="/products">
                      Explore Collection <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </Dialog.Close>
              </div>
            ) : (
              <ul className="divide-y divide-[#c5bcb0]">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex gap-4 py-5">
                    <Link
                      href={`/products/${item.productSlug}`}
                      onClick={() => setOpen(false)}
                      className="h-24 w-20 shrink-0 overflow-hidden border border-[#c5bcb0] bg-[#f2efe9]"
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
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/products/${item.productSlug}`}
                            onClick={() => setOpen(false)}
                            className="font-serif text-base leading-snug text-[#13100c] hover:underline"
                          >
                            {item.productTitle}
                          </Link>
                          <p className="mt-0.5 text-[11px] uppercase tracking-[0.1em] text-[#6c6052]">
                            {item.variantTitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleQty(item.variantId, 0)}
                          aria-label="Remove item"
                          className="text-[#6c6052] hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#aba093] bg-[#f2efe9]">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              handleQty(item.variantId, item.quantity - 1)
                            }
                            className="px-2.5 py-1 text-[#6c6052] hover:text-[#13100c] cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2.5 text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={
                              isPending || item.quantity >= item.availableStock
                            }
                            onClick={() =>
                              handleQty(item.variantId, item.quantity + 1)
                            }
                            className="px-2.5 py-1 text-[#6c6052] hover:text-[#13100c] disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-xs font-medium tracking-wide tabular-nums">
                          {formatPKR(item.lineTotalPaisas)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {cart.items.length > 0 && (
            <div className="border-t border-[#aba093] bg-[#f2efe9] px-6 py-5 space-y-4">
              {feedback && (
                <p className="border border-destructive/30 bg-[#f3e4e2] px-3 py-2 text-xs text-destructive">
                  {feedback}
                </p>
              )}

              {cart.discountCode ? (
                <div className="flex items-center justify-between border border-[#aba093] bg-[#e7e2db] px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Tag className="h-3.5 w-3.5 text-[#2f523a]" />
                    Privilege{" "}
                    <span className="font-mono">{cart.discountCode}</span>{" "}
                    applied
                  </span>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleRemoveCoupon}
                    className="text-[11px] uppercase tracking-wider text-[#6c6052] hover:text-[#13100c] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Privilege code (e.g. WELCOME10)"
                    className="h-9 bg-[#faf8f4] text-xs uppercase"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    className="h-9"
                  >
                    Apply
                  </Button>
                </form>
              )}

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[#6c6052]">
                  <span className="uppercase tracking-[0.12em]">Subtotal</span>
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
                <div className="flex justify-between border-t border-[#c5bcb0] pt-2.5 text-sm font-semibold">
                  <span className="uppercase tracking-[0.12em]">
                    Estimated Total
                  </span>
                  <span className="tabular-nums">{formatPKR(netSubtotal)}</span>
                </div>
                <p className="text-[11px] text-[#6c6052]">
                  Shipping calculated by destination city at checkout.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Dialog.Close asChild>
                  <Button asChild variant="outline">
                    <Link href="/cart">View Bag</Link>
                  </Button>
                </Dialog.Close>
                <Dialog.Close asChild>
                  <Button asChild>
                    <Link href="/checkout">Checkout →</Link>
                  </Button>
                </Dialog.Close>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
