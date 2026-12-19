import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { orders, users } from "@/server/db/schema";
import { requireAdminUser } from "@/server/auth/session";
import { formatPKR, formatPakistaniPhone } from "@/lib/pakistan";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  await requireAdminUser("customers:view");

  const rows = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      phoneE164: users.phoneE164,
      isActive: users.isActive,
      createdAt: users.createdAt,
      orderCount: sql<number>`count(${orders.id})::int`,
      lifetimeSpendPaisas: sql<number>`coalesce(sum(CASE WHEN ${orders.status} <> 'cancelled' THEN ${orders.totalPaisas} ELSE 0 END), 0)::bigint`,
    })
    .from(users)
    .leftJoin(orders, eq(orders.userId, users.id))
    .where(eq(users.role, "customer"))
    .groupBy(users.id)
    .orderBy(desc(users.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">Customers</h1>
        <p className="text-xs text-muted-foreground">
          {rows.length} registered customer accounts
        </p>
      </div>

      <div className="overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-muted-foreground">
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Mobile</th>
                <th className="px-4 py-3 font-medium">Orders</th>
                <th className="px-4 py-3 font-medium">Lifetime Spend</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.fullName}</p>
                    <p className="text-muted-foreground">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-muted-foreground">
                    {c.phoneE164 ? formatPakistaniPhone(c.phoneE164) : "—"}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{c.orderCount}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {formatPKR(Number(c.lifetimeSpendPaisas))}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(c.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={c.isActive ? "success" : "secondary"}>
                      {c.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
