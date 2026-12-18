import { desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/server/db";
import {
  auditLogs,
  orderItems,
  orders,
  paymentProofs,
  productVariants,
  users,
} from "@/server/db/schema";

export async function getAdminDashboardAnalytics() {
  const [
    orderSummaryRows,
    pendingProofsRows,
    lowStockRows,
    customerCountRows,
    recentOrders,
    paymentMixRows,
    dailySeriesRows,
    topProductsRows,
    recentActivity,
  ] = await Promise.all([
    db
      .select({
        totalOrders: sql<number>`count(*)::int`,
        grossRevenuePaisas: sql<number>`coalesce(sum(${orders.totalPaisas}), 0)::bigint`,
        paidRevenuePaisas: sql<number>`coalesce(sum(CASE WHEN ${orders.paymentStatus} = 'paid' THEN ${orders.totalPaisas} ELSE 0 END), 0)::bigint`,
        pendingOrders: sql<number>`count(*) FILTER (WHERE ${orders.status} IN ('pending_confirmation', 'awaiting_payment', 'awaiting_payment_verification', 'confirmed', 'processing'))::int`,
      })
      .from(orders)
      .where(ne(orders.status, "cancelled")),

    db
      .select({ count: sql<number>`count(*)::int` })
      .from(paymentProofs)
      .where(eq(paymentProofs.status, "pending")),

    db
      .select({ count: sql<number>`count(*)::int` })
      .from(productVariants)
      .where(
        sql`${productVariants.isActive} = true AND ${productVariants.stockQuantity} <= ${productVariants.lowStockThreshold}`
      ),

    db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.role, "customer")),

    db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(8),

    db
      .select({
        method: orders.paymentMethod,
        count: sql<number>`count(*)::int`,
        totalPaisas: sql<number>`coalesce(sum(${orders.totalPaisas}), 0)::bigint`,
      })
      .from(orders)
      .where(ne(orders.status, "cancelled"))
      .groupBy(orders.paymentMethod),

    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${orders.createdAt}), 'YYYY-MM-DD')`,
        orderCount: sql<number>`count(*)::int`,
        revenuePaisas: sql<number>`coalesce(sum(${orders.totalPaisas}), 0)::bigint`,
      })
      .from(orders)
      .where(
        sql`${orders.status} <> 'cancelled' AND ${orders.createdAt} >= NOW() - INTERVAL '14 days'`
      )
      .groupBy(sql`date_trunc('day', ${orders.createdAt})`)
      .orderBy(sql`date_trunc('day', ${orders.createdAt}) ASC`),

    db
      .select({
        productTitle: orderItems.productTitle,
        unitsSold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
        revenuePaisas: sql<number>`coalesce(sum(${orderItems.lineTotalPaisas}), 0)::bigint`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(ne(orders.status, "cancelled"))
      .groupBy(orderItems.productTitle)
      .orderBy(desc(sql`sum(${orderItems.lineTotalPaisas})`))
      .limit(5),

    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        actorName: users.fullName,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(10),
  ]);

  const summary = orderSummaryRows[0] ?? {
    totalOrders: 0,
    grossRevenuePaisas: 0,
    paidRevenuePaisas: 0,
    pendingOrders: 0,
  };

  const grossRevenuePaisas = Number(summary.grossRevenuePaisas ?? 0);
  const paidRevenuePaisas = Number(summary.paidRevenuePaisas ?? 0);
  const totalOrders = Number(summary.totalOrders ?? 0);
  const avgOrderValuePaisas =
    totalOrders > 0 ? Math.round(grossRevenuePaisas / totalOrders) : 0;

  return {
    kpis: {
      grossRevenuePaisas,
      paidRevenuePaisas,
      totalOrders,
      pendingOrders: Number(summary.pendingOrders ?? 0),
      avgOrderValuePaisas,
      pendingBankVerifications: Number(pendingProofsRows[0]?.count ?? 0),
      lowStockVariants: Number(lowStockRows[0]?.count ?? 0),
      totalCustomers: Number(customerCountRows[0]?.count ?? 0),
    },
    recentOrders,
    paymentMix: paymentMixRows.map((p) => ({
      method: p.method,
      count: Number(p.count),
      totalPaisas: Number(p.totalPaisas),
    })),
    dailySeries: dailySeriesRows.map((d) => ({
      day: d.day,
      orderCount: Number(d.orderCount),
      revenuePaisas: Number(d.revenuePaisas),
    })),
    topProducts: topProductsRows.map((p) => ({
      productTitle: p.productTitle,
      unitsSold: Number(p.unitsSold),
      revenuePaisas: Number(p.revenuePaisas),
    })),
    recentActivity,
  };
}
