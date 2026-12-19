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
    <div className="mx-auto max-w-[1180px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-[#c5bcb0] pb-6">
        <p className="luxury-eyebrow text-[#6c6052]">Your Selection</p>
        <h1 className="mt-2 font-serif text-3xl font-normal text-[#13100c]">
          Shopping Bag
        </h1>
      </div>

      {cart.items.length === 0 ? (
        <div className="mt-10 border border-[#c5bcb0] bg-[#f2efe9] py-20 text-center">
          <p className="font-serif text-xl text-[#13100c]">
            Your shopping bag is currently empty.
          </p>
          <p className="mt-1.5 text-xs text-[#6c6052]">
            Explore our home décor collections and add pieces to proceed.
          </p>
          <Button asChild className="mt-6">
            <Link href="/products">Explore Collections</Link>
          </Button>
        </div>
      ) : (
        <CartPageClient initialCart={cart} />
      )}
    </div>
  );
}
