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
    <div className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-baseline justify-between border-b border-border pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Checkout</h1>
        <Link href="/cart" className="text-xs text-muted-foreground hover:underline">
          Return to Cart
        </Link>
      </div>

      {cart.items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-border py-20 text-center">
          <p className="text-sm font-medium">Your cart is empty.</p>
          <Button asChild className="mt-4">
            <Link href="/products">Shop Products</Link>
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
