import { and, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { customerNotifications } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import { getBrandSettings } from "@/server/integrations/config.service";
import { listCategories } from "@/server/services/catalog.service";
import { getCurrentCart } from "@/server/services/cart.service";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { StorefrontFooter } from "@/components/storefront/storefront-footer";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const [brand, categories, cart] = await Promise.all([
    getBrandSettings(),
    listCategories(true),
    getCurrentCart(user?.id),
  ]);

  let unreadNotifications = 0;
  if (user) {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(customerNotifications)
      .where(
        and(
          eq(customerNotifications.userId, user.id),
          eq(customerNotifications.isRead, false)
        )
      );
    unreadNotifications = Number(row?.count ?? 0);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <StorefrontHeader
        brand={brand}
        categories={categories}
        cart={cart}
        user={user}
        unreadNotifications={unreadNotifications}
      />
      <main className="flex-1">{children}</main>
      <StorefrontFooter brand={brand} categories={categories} />
    </div>
  );
}
