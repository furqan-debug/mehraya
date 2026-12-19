import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { customerAddresses } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import { getCurrentCart } from "@/server/services/cart.service";
import {
  getBankTransferPolicy,
  getCodPolicy,
} from "@/server/integrations/config.service";
import { listOnlinePaymentGatewayStatuses } from "@/server/integrations/payments";
import { CheckoutClient } from "@/components/storefront/checkout-client";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  const [cart, codPolicy, bankPolicy, onlineGateways, savedAddresses] =
    await Promise.all([
      getCurrentCart(user?.id),
      getCodPolicy(),
      getBankTransferPolicy(),
      listOnlinePaymentGatewayStatuses(),
      user
        ? db
            .select()
            .from(customerAddresses)
            .where(eq(customerAddresses.userId, user.id))
            .orderBy(desc(customerAddresses.isDefault))
        : Promise.resolve([]),
    ]);

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex items-baseline justify-between border-b border-[#c5bcb0] pb-5">
        <div>
          <p className="luxury-eyebrow text-[#6c6052]">Mehraya Concierge</p>
          <h1 className="mt-1 font-serif text-3xl font-normal text-[#13100c]">
            Checkout
          </h1>
        </div>
        <Link
          href="/cart"
          className="text-[11px] uppercase tracking-[0.16em] text-[#6c6052] hover:text-[#13100c]"
        >
          ← Return to Bag
        </Link>
      </div>

      {cart.items.length === 0 ? (
        <div className="mt-10 border border-[#c5bcb0] bg-[#f2efe9] py-20 text-center">
          <p className="font-serif text-xl text-[#13100c]">
            Your shopping bag is empty.
          </p>
          <Button asChild className="mt-5">
            <Link href="/products">Explore Collections</Link>
          </Button>
        </div>
      ) : (
        <CheckoutClient
          cart={cart}
          user={user}
          savedAddresses={savedAddresses}
          codPolicy={codPolicy}
          bankTransferEnabled={bankPolicy.enabled}
          onlineGateways={onlineGateways}
        />
      )}
    </div>
  );
}
