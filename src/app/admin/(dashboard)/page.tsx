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
  const { kpis, recentOrders, paymentMix, dailySeries, topProducts, recentActivity } =
    data;

  const maxDailyRev = Math.max(
    1,
    ...dailySeries.map((d) => d.revenuePaisas)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Commerce Overview
          </h1>
          <p className="text-xs text-muted-foreground">
            Live revenue, order pipeline, and operational alerts in PKR.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/orders">Manage Orders</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/products/new">+ New Product</Link>
          </Button>
        </div>
      </div>

      {/* Actionable Operational Alerts */}
      {(kpis.pendingBankVerifications > 0 || kpis.lowStockVariants > 0) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {kpis.pendingBankVerifications > 0 && (
            <Link
              href="/admin/payments/verifications"
              className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 hover:bg-amber-100/70"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <Landmark className="h-4 w-4" />
                {kpis.pendingBankVerifications} Bank Transfer receipt(s) awaiting
                manual verification
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
          {kpis.lowStockVariants > 0 && (
            <Link
              href="/admin/inventory?lowStock=1"
              className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3 text-xs text-foreground hover:bg-muted"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                {kpis.lowStockVariants} SKU variant(s) at or below low-stock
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
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Gross Revenue (PKR)
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {formatPKR(kpis.grossRevenuePaisas)}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
              Paid: {formatPKR(kpis.paidRevenuePaisas)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Orders
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {kpis.totalOrders}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {kpis.pendingOrders} active in pipeline
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Average Order Value
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {formatPKR(kpis.avgOrderValuePaisas)}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Excluding cancelled orders
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Registered Customers
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {kpis.totalCustomers}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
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
              <p className="py-12 text-center text-xs text-muted-foreground">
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
                          className="w-full max-w-[36px] rounded-t-sm bg-primary transition-all hover:opacity-80"
                        />
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground">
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
              <p className="py-8 text-center text-xs text-muted-foreground">
                No orders yet.
              </p>
            ) : (
              paymentMix.map((m) => (
                <div
                  key={m.method}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium uppercase">
                      {m.method.replace("_", " ")}
                    </p>
                    <p className="text-muted-foreground">{m.count} orders</p>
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
              className="text-xs text-muted-foreground hover:underline"
            >
              View all →
            </Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No orders placed yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="pb-2.5 font-medium">Order</th>
                      <th className="pb-2.5 font-medium">Customer</th>
                      <th className="pb-2.5 font-medium">Method</th>
                      <th className="pb-2.5 font-medium">Status</th>
                      <th className="pb-2.5 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {recentOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-surface-subtle">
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
                          <p className="text-[11px] text-muted-foreground">
                            {o.shippingAddress.city}
                          </p>
                        </td>
                        <td className="py-3 uppercase text-muted-foreground">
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
              <CardTitle>Top Products</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {topProducts.length === 0 ? (
                <p className="text-muted-foreground">No sales data yet.</p>
              ) : (
                topProducts.map((p) => (
                  <div
                    key={p.productTitle}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.productTitle}</p>
                      <p className="text-muted-foreground">
                        {p.unitsSold} units sold
                      </p>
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
                <p className="text-muted-foreground">No activity logged yet.</p>
              ) : (
                recentActivity.slice(0, 6).map((a) => (
                  <div key={a.id} className="border-l-2 border-border pl-3">
                    <p className="font-medium font-mono text-[11px]">
                      {a.action}
                    </p>
                    <p className="text-muted-foreground">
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
