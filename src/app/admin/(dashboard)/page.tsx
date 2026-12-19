import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Landmark,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
} from "lucide-react";
import { requireAdminUser } from "@/server/auth/session";
import { getAdminDashboardAnalytics } from "@/server/services/analytics.service";
import { formatPKR } from "@/lib/pakistan";
import { formatDateTime } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requireAdminUser("dashboard:view");
  const data = await getAdminDashboardAnalytics();
  const {
    kpis,
    recentOrders,
    paymentMix,
    dailySeries,
    topProducts,
    recentActivity,
  } = data;

  const maxDailyRev = Math.max(1, ...dailySeries.map((d) => d.revenuePaisas));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#c5bcb0] pb-5">
        <div>
          <p className="luxury-eyebrow text-[#6c6052]">Maison Operations</p>
          <h1 className="mt-1 font-serif text-3xl font-normal text-[#13100c]">
            Executive Overview
          </h1>
          <p className="mt-0.5 text-xs text-[#6c6052]">
            Live revenue, order pipeline, and verification alerts in PKR.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/orders">Manage Orders</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/products/new">+ New Décor Piece</Link>
          </Button>
        </div>
      </div>

      {/* Actionable Operational Alerts */}
      {(kpis.pendingBankVerifications > 0 || kpis.lowStockVariants > 0) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {kpis.pendingBankVerifications > 0 && (
            <Link
              href="/admin/payments/verifications"
              className="flex items-center justify-between border border-[#8a5a19]/35 bg-[#f2eadc] px-4 py-3 text-xs text-[#5d3b0e] hover:bg-[#ebe0cd]"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <Landmark className="h-4 w-4" />
                {kpis.pendingBankVerifications} Bank Transfer receipt(s)
                awaiting verification
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
          {kpis.lowStockVariants > 0 && (
            <Link
              href="/admin/inventory?lowStock=1"
              className="flex items-center justify-between border border-[#c5bcb0] bg-[#f2efe9] px-4 py-3 text-xs text-[#13100c] hover:bg-[#e7e2db]"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 text-[#8a5a19]" />
                {kpis.lowStockVariants} SKU edition(s) at or below low-stock
                threshold
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[#6c6052]">
              Gross Revenue
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-[#6c6052]" />
          </CardHeader>
          <CardContent>
            <p className="font-serif text-2xl font-medium tabular-nums text-[#13100c]">
              {formatPKR(kpis.grossRevenuePaisas)}
            </p>
            <p className="mt-1 text-[11px] text-[#6c6052] tabular-nums">
              Settled: {formatPKR(kpis.paidRevenuePaisas)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[#6c6052]">
              Orders
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-[#6c6052]" />
          </CardHeader>
          <CardContent>
            <p className="font-serif text-2xl font-medium tabular-nums text-[#13100c]">
              {kpis.totalOrders}
            </p>
            <p className="mt-1 text-[11px] text-[#6c6052]">
              {kpis.pendingOrders} active in pipeline
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[#6c6052]">
              Average Order Value
            </CardTitle>
            <Package className="h-4 w-4 text-[#6c6052]" />
          </CardHeader>
          <CardContent>
            <p className="font-serif text-2xl font-medium tabular-nums text-[#13100c]">
              {formatPKR(kpis.avgOrderValuePaisas)}
            </p>
            <p className="mt-1 text-[11px] text-[#6c6052]">
              Excluding cancelled orders
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[#6c6052]">
              Registered Clients
            </CardTitle>
            <Users className="h-4 w-4 text-[#6c6052]" />
          </CardHeader>
          <CardContent>
            <p className="font-serif text-2xl font-medium tabular-nums text-[#13100c]">
              {kpis.totalCustomers}
            </p>
            <p className="mt-1 text-[11px] text-[#6c6052]">
              Plus guest checkouts
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts & Mix Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Revenue Trend (Last 14 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            {dailySeries.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#6c6052]">
                No order revenue recorded in the last 14 days yet.
              </p>
            ) : (
              <div className="flex h-48 items-end gap-2 pt-4">
                {dailySeries.map((d) => {
                  const pct = Math.max(
                    8,
                    Math.round((d.revenuePaisas / maxDailyRev) * 100)
                  );
                  return (
                    <div
                      key={d.day}
                      className="flex flex-1 flex-col items-center gap-2"
                    >
                      <div className="w-full flex flex-col items-center justify-end h-36">
                        <div
                          title={`${d.day}: ${formatPKR(d.revenuePaisas)} (${d.orderCount} orders)`}
                          style={{ height: `${pct}%` }}
                          className="w-full max-w-[36px] bg-[#3e3327] transition-all hover:bg-[#13100c]"
                        />
                      </div>
                      <span className="font-mono text-[10px] text-[#6c6052]">
                        {d.day.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Payment Method Mix</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {paymentMix.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6c6052]">
                No orders yet.
              </p>
            ) : (
              paymentMix.map((m) => (
                <div
                  key={m.method}
                  className="flex items-center justify-between border border-[#c5bcb0] bg-[#faf8f4] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium uppercase tracking-wider">
                      {m.method.replace("_", " ")}
                    </p>
                    <p className="text-[#6c6052]">{m.count} orders</p>
                  </div>
                  <span className="font-semibold tabular-nums">
                    {formatPKR(m.totalPaisas)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders & Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Orders</CardTitle>
            <Link
              href="/admin/orders"
              className="text-xs text-[#6c6052] hover:text-[#13100c]"
            >
              View all →
            </Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6c6052]">
                No orders placed yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#c5bcb0] text-[#6c6052]">
                      <th className="pb-2.5 font-medium">Order</th>
                      <th className="pb-2.5 font-medium">Client</th>
                      <th className="pb-2.5 font-medium">Method</th>
                      <th className="pb-2.5 font-medium">Status</th>
                      <th className="pb-2.5 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#c5bcb0]/70">
                    {recentOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-[#e7e2db]/50">
                        <td className="py-3 font-mono font-medium">
                          <Link
                            href={`/admin/orders/${o.id}`}
                            className="hover:underline"
                          >
                            {o.orderNumber}
                          </Link>
                        </td>
                        <td className="py-3">
                          <p className="font-medium">{o.customerName}</p>
                          <p className="text-[11px] text-[#6c6052]">
                            {o.shippingAddress.city}
                          </p>
                        </td>
                        <td className="py-3 uppercase text-[#6c6052]">
                          {o.paymentMethod.replace("_", " ")}
                        </td>
                        <td className="py-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="py-3 text-right font-semibold tabular-nums">
                          {formatPKR(o.totalPaisas)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Top Pieces</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {topProducts.length === 0 ? (
                <p className="text-[#6c6052]">No sales data yet.</p>
              ) : (
                topProducts.map((p) => (
                  <div
                    key={p.productTitle}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-serif text-sm">
                        {p.productTitle}
                      </p>
                      <p className="text-[#6c6052]">{p.unitsSold} units sold</p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatPKR(p.revenuePaisas)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {recentActivity.length === 0 ? (
                <p className="text-[#6c6052]">No activity logged yet.</p>
              ) : (
                recentActivity.slice(0, 6).map((a) => (
                  <div key={a.id} className="border-l border-[#aba093] pl-3">
                    <p className="font-medium font-mono text-[11px]">
                      {a.action}
                    </p>
                    <p className="text-[#6c6052]">
                      {a.actorName || "System"} · {formatDateTime(a.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
