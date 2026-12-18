import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import {
  customerAddresses,
  customerNotifications,
  orders,
  wishlists,
} from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { formatPKR } from "@/lib/pakistan";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";

export const dynamic = "force-dynamic";

export default async function AccountOverviewPage() {
  const user = await requireUser("/login");

  const [recentOrders, addresses, wishlistItems, unreadNotifs] =
    await Promise.all([
      db
        .select()
        .from(orders)
        .where(eq(orders.userId, user.id))
        .orderBy(desc(orders.createdAt))
        .limit(5),
      db
        .select()
        .from(customerAddresses)
        .where(eq(customerAddresses.userId, user.id)),
      db
        .select()
        .from(wishlists)
        .where(eq(wishlists.userId, user.id)),
      db
        .select()
        .from(customerNotifications)
        .where(eq(customerNotifications.userId, user.id))
        .orderBy(desc(customerNotifications.createdAt))
        .limit(4),
    ]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border p-5">
          <p className="text-xs text-muted-foreground">Total Orders</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {recentOrders.length}
          </p>
        </div>
        <div className="rounded-xl border border-border p-5">
          <p className="text-xs text-muted-foreground">Saved Addresses</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {addresses.length}
          </p>
        </div>
        <div className="rounded-xl border border-border p-5">
          <p className="text-xs text-muted-foreground">Wishlist Items</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {wishlistItems.length}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-border p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent Orders</h2>
          <Link
            href="/account/orders"
            className="text-xs text-muted-foreground hover:underline"
          >
            View all →
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            You haven&apos;t placed any orders yet.
          </p>
        ) : (
          <div className="divide-y divide-border text-xs">
            {recentOrders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <Link
                    href={`/orders/${encodeURIComponent(o.orderNumber)}/confirmation?token=${encodeURIComponent(o.trackingToken)}`}
                    className="font-mono font-medium hover:underline"
                  >
                    {o.orderNumber}
                  </Link>
                  <p className="text-muted-foreground">
                    {formatDate(o.createdAt)} · {o.paymentMethod.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={o.status} />
                  <span className="font-semibold tabular-nums">
                    {formatPKR(o.totalPaisas)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {unreadNotifs.length > 0 && (
        <section className="rounded-xl border border-border p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Latest Notifications</h2>
            <Link
              href="/account/notifications"
              className="text-xs text-muted-foreground hover:underline"
            >
              View all →
            </Link>
          </div>
          <ul className="divide-y divide-border text-xs">
            {unreadNotifs.map((n) => (
              <li key={n.id} className="py-2.5">
                <p className="font-medium">{n.title}</p>
                <p className="text-muted-foreground">{n.message}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
