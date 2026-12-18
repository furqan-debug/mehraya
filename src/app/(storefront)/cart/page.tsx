import Link from "next/link";
import { getCurrentUser } from "@/server/auth/session";
import { getCurrentCart } from "@/server/services/cart.service";
import { CartPageClient } from "@/components/storefront/cart-page-client";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const user = await getCurrentUser();
  const cart = await getCurrentCart(user?.id);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Shopping Cart</h1>
      {cart.items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border py-20 text-center">
          <p className="text-sm font-medium">Your shopping cart is empty.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Explore our catalog and add items to proceed to checkout.
          </p>
          <Button asChild className="mt-5">
            <Link href="/products">Continue Shopping</Link>
          </Button>
        </div>
      ) : (
        <CartPageClient initialCart={cart} />
      )}
    </div>
  );
}
