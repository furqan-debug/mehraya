import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { orders } from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { formatPKR } from "@/lib/pakistan";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const user = await requireUser("/login");
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt));

  return (
    <div className="space-y-5">
      <h2 className="font-serif text-2xl text-[#13100c]">Order History</h2>
      {rows.length === 0 ? (
        <div className="border border-[#c5bcb0] bg-[#f2efe9] py-14 text-center">
          <p className="font-serif text-lg text-[#13100c]">No orders yet</p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link href="/products">Explore Collections</Link>
          </Button>
        </div>
      ) : (
        <div className="divide-y divide-[#c5bcb0] border border-[#c5bcb0] bg-[#f2efe9]">
          {rows.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs"
            >
              <div className="space-y-1">
                <p className="font-mono text-sm font-semibold text-[#13100c]">
                  {o.orderNumber}
                </p>
                <p className="text-[#6c6052]">
                  {formatDateTime(o.createdAt)} ·{" "}
                  {o.paymentMethod.replace("_", " ").toUpperCase()} ·{" "}
                  {o.shippingAddress.city}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={o.status} />
                <StatusBadge status={o.paymentStatus} />
                <span className="text-sm font-semibold tabular-nums">
                  {formatPKR(o.totalPaisas)}
                </span>
                <Button asChild variant="outline" size="sm">
                  <Link
                    href={`/orders/${encodeURIComponent(o.orderNumber)}/confirmation?token=${encodeURIComponent(o.trackingToken)}`}
                  >
                    Details
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
