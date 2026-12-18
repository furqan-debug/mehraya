"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import type { HydratedCart } from "@/server/services/cart.service";
import {
  applyCouponAction,
  removeCouponAction,
  updateCartQtyAction,
} from "@/server/actions/cart.actions";
import { formatPKR } from "@/lib/pakistan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CartSheet({ initialCart }: { initialCart: HydratedCart }) {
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

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open shopping cart"
          className="relative inline-flex h-9 items-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
        >
          <ShoppingBag className="h-4 w-4" />
          <span className="hidden sm:inline">Cart</span>
          {cart.itemCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
              {cart.itemCount}
            </span>
          )}
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-background shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <Dialog.Title className="text-sm font-semibold tracking-tight">
              Shopping Cart ({cart.itemCount})
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close cart"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {cart.items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium">Your cart is empty</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Browse our catalog to add items.
                </p>
                <Dialog.Close asChild>
                  <Button asChild variant="outline" size="sm" className="mt-5">
                    <Link href="/products">Explore Products</Link>
                  </Button>
                </Dialog.Close>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex gap-4 py-4">
                    <Link
                      href={`/products/${item.productSlug}`}
                      onClick={() => setOpen(false)}
                      className="h-20 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted"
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
                            className="text-sm font-medium leading-snug hover:underline"
                          >
                            {item.productTitle}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {item.variantTitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleQty(item.variantId, 0)}
                          aria-label="Remove item"
                          className="text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-border">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              handleQty(item.variantId, item.quantity - 1)
                            }
                            className="px-2 py-1 text-muted-foreground hover:text-foreground cursor-pointer"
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
                            className="px-2 py-1 text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-medium tabular-nums">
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
            <div className="border-t border-border bg-surface-subtle px-5 py-4 space-y-4">
              {feedback && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {feedback}
                </p>
              )}

              {cart.discountCode ? (
                <div className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Tag className="h-3.5 w-3.5 text-emerald-700" />
                    Code <span className="font-mono">{cart.discountCode}</span>{" "}
                    applied
                  </span>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleRemoveCoupon}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Discount code (e.g. WELCOME10)"
                    className="h-9 text-xs uppercase"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                  >
                    Apply
                  </Button>
                </form>
              )}

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatPKR(cart.subtotalPaisas)}
                  </span>
                </div>
                {cart.discountPaisas > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="tabular-nums">
                      -{formatPKR(cart.discountPaisas)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 font-semibold">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatPKR(netSubtotal)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Shipping fee calculated by city at checkout.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Dialog.Close asChild>
                  <Button asChild variant="outline">
                    <Link href="/cart">View Cart</Link>
                  </Button>
                </Dialog.Close>
                <Dialog.Close asChild>
                  <Button asChild>
                    <Link href="/checkout">Checkout</Link>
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
