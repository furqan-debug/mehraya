import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/server/db";
import {
  bankAccounts,
  inventoryMovements,
  orderItems,
  orders,
  orderStatusHistory,
  paymentProofs,
  paymentTransactions,
  productVariants,
  refunds,
  shipments,
  type CourierCode,
  type OrderStatus,
} from "@/server/db/schema";
import { formatPKR } from "@/lib/pakistan";
import { recordAuditLog } from "@/server/audit";
import { bookLiveCourierShipment } from "@/server/integrations/couriers";
import { dispatchOrderNotification } from "@/server/integrations/notifications";

export async function adminListOrders(filters?: {
  status?: string;
  paymentMethod?: string;
  q?: string;
}) {
  const conditions = [];
  if (filters?.status && filters.status !== "all") {
    conditions.push(eq(orders.status, filters.status as OrderStatus));
  }
  if (filters?.paymentMethod && filters.paymentMethod !== "all") {
    conditions.push(
      eq(
        orders.paymentMethod,
        filters.paymentMethod as "cod" | "bank_transfer" | "safepay" | "payfast"
      )
    );
  }
  if (filters?.q?.trim()) {
    const like = `%${filters.q.trim()}%`;
    conditions.push(
      sql`(${orders.orderNumber} ILIKE ${like} OR ${orders.customerName} ILIKE ${like} OR ${orders.customerPhoneE164} ILIKE ${like} OR ${orders.customerEmail} ILIKE ${like})`
    );
  }

  return db
    .select()
    .from(orders)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(100);
}

export async function adminGetOrderDetail(orderId: number) {
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  const order = rows[0];
  if (!order) return null;

  const [items, history, orderShipments, proofs, orderRefunds, transactions] =
    await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, order.id))
        .orderBy(desc(orderStatusHistory.createdAt)),
      db.select().from(shipments).where(eq(shipments.orderId, order.id)),
      db
        .select({
          proof: paymentProofs,
          bankName: bankAccounts.bankName,
        })
        .from(paymentProofs)
        .leftJoin(bankAccounts, eq(paymentProofs.bankAccountId, bankAccounts.id))
        .where(eq(paymentProofs.orderId, order.id))
        .orderBy(desc(paymentProofs.createdAt)),
      db
        .select()
        .from(refunds)
        .where(eq(refunds.orderId, order.id))
        .orderBy(desc(refunds.createdAt)),
      db
        .select()
        .from(paymentTransactions)
        .where(eq(paymentTransactions.orderId, order.id))
        .orderBy(desc(paymentTransactions.createdAt)),
    ]);

  return {
    order,
    items,
    history,
    shipments: orderShipments,
    paymentProofs: proofs.map((p) => ({ ...p.proof, bankName: p.bankName })),
    refunds: orderRefunds,
    transactions,
  };
}

export async function adminListPendingPaymentProofs() {
  return db
    .select({
      proofId: paymentProofs.id,
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      customerName: orders.customerName,
      customerPhoneE164: orders.customerPhoneE164,
      payerName: paymentProofs.payerName,
      transactionReference: paymentProofs.transactionReference,
      amountPaisas: paymentProofs.amountPaisas,
      receiptUrl: paymentProofs.receiptUrl,
      status: paymentProofs.status,
      createdAt: paymentProofs.createdAt,
      bankName: bankAccounts.bankName,
    })
    .from(paymentProofs)
    .innerJoin(orders, eq(paymentProofs.orderId, orders.id))
    .leftJoin(bankAccounts, eq(paymentProofs.bankAccountId, bankAccounts.id))
    .orderBy(
      sql`CASE WHEN ${paymentProofs.status} = 'pending' THEN 0 ELSE 1 END`,
      desc(paymentProofs.createdAt)
    )
    .limit(100);
}

export async function adminReviewPaymentProof(params: {
  actorUserId: number;
  proofId: number;
  decision: "verified" | "rejected";
  reviewNote?: string;
}): Promise<void> {
  const proofRows = await db
    .select()
    .from(paymentProofs)
    .where(eq(paymentProofs.id, params.proofId))
    .limit(1);
  const proof = proofRows[0];
  if (!proof) throw new Error("Payment proof not found.");

  const orderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, proof.orderId))
    .limit(1);
  const order = orderRows[0];
  if (!order) throw new Error("Associated order not found.");

  await db.transaction(async (tx) => {
    await tx
      .update(paymentProofs)
      .set({
        status: params.decision,
        reviewedByUserId: params.actorUserId,
        reviewNote: params.reviewNote?.trim() || null,
        reviewedAt: new Date(),
      })
      .where(eq(paymentProofs.id, proof.id));

    if (params.decision === "verified") {
      await tx
        .update(orders)
        .set({
          paymentStatus: "paid",
          status:
            order.status === "awaiting_payment_verification" ||
            order.status === "awaiting_payment"
              ? "confirmed"
              : order.status,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id));

      await tx
        .update(paymentTransactions)
        .set({ status: "paid", updatedAt: new Date() })
        .where(eq(paymentTransactions.orderId, order.id));

      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        actorUserId: params.actorUserId,
        fromStatus: order.status,
        toStatus: "confirmed",
        note: `Bank transfer verified (TID: ${proof.transactionReference}). ${params.reviewNote?.trim() ?? ""}`.trim(),
      });
    } else {
      await tx
        .update(orders)
        .set({
          paymentStatus: "unpaid",
          status: "awaiting_payment",
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id));

      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        actorUserId: params.actorUserId,
        fromStatus: order.status,
        toStatus: "awaiting_payment",
        note: `Bank transfer proof rejected: ${params.reviewNote?.trim() || "Could not verify receipt"}`,
      });
    }
  });

  await recordAuditLog({
    actorUserId: params.actorUserId,
    action: `payment_proof.${params.decision}`,
    entityType: "order",
    entityId: order.id,
    metadata: {
      proofId: proof.id,
      transactionReference: proof.transactionReference,
      reviewNote: params.reviewNote,
    },
  });

  await dispatchOrderNotification({
    orderId: order.id,
    userId: order.userId,
    customerPhoneE164: order.customerPhoneE164,
    eventType:
      params.decision === "verified" ? "payment.verified" : "payment.rejected",
    title:
      params.decision === "verified"
        ? `Payment verified for ${order.orderNumber}`
        : `Action needed for ${order.orderNumber}`,
    message:
      params.decision === "verified"
        ? `Your bank transfer of ${formatPKR(order.totalPaisas)} has been verified. Your order is now confirmed for dispatch.`
        : `Your transfer proof could not be verified (${params.reviewNote?.trim() || "please re-upload a clear receipt"}).`,
    linkHref: `/orders/${encodeURIComponent(order.orderNumber)}/confirmation?token=${encodeURIComponent(order.trackingToken)}`,
  });
}

export async function adminUpdateOrderStatus(params: {
  actorUserId: number;
  orderId: number;
  nextStatus: OrderStatus;
  note?: string;
}): Promise<void> {
  const order = (
    await db.select().from(orders).where(eq(orders.id, params.orderId)).limit(1)
  )[0];
  if (!order) throw new Error("Order not found.");

  if (params.nextStatus === "cancelled") {
    return adminCancelOrder({
      actorUserId: params.actorUserId,
      orderId: params.orderId,
      reason: params.note || "Cancelled by administrator",
    });
  }

  await db.transaction(async (tx) => {
    const updates: Partial<typeof orders.$inferInsert> = {
      status: params.nextStatus,
      updatedAt: new Date(),
    };

    if (params.nextStatus === "delivered") {
      updates.fulfillmentStatus = "fulfilled";
      if (order.paymentMethod === "cod") {
        updates.paymentStatus = "paid";
      }
    }

    await tx.update(orders).set(updates).where(eq(orders.id, order.id));
    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      actorUserId: params.actorUserId,
      fromStatus: order.status,
      toStatus: params.nextStatus,
      note: params.note?.trim() || `Status updated to ${params.nextStatus}`,
    });
  });

  await recordAuditLog({
    actorUserId: params.actorUserId,
    action: "order.status_updated",
    entityType: "order",
    entityId: order.id,
    metadata: { from: order.status, to: params.nextStatus, note: params.note },
  });

  await dispatchOrderNotification({
    orderId: order.id,
    userId: order.userId,
    customerPhoneE164: order.customerPhoneE164,
    eventType: `order.${params.nextStatus}`,
    title: `Order ${order.orderNumber} is now ${params.nextStatus.replaceAll("_", " ")}`,
    message:
      params.note?.trim() ||
      `Your order status has been updated to ${params.nextStatus.replaceAll("_", " ")}.`,
    linkHref: `/orders/${encodeURIComponent(order.orderNumber)}/confirmation?token=${encodeURIComponent(order.trackingToken)}`,
  });
}

export async function adminCreateShipment(params: {
  actorUserId: number;
  orderId: number;
  courierCode: CourierCode;
  manualCourierName?: string;
  manualTrackingNumber?: string;
  manualTrackingUrl?: string;
}): Promise<void> {
  const detail = await adminGetOrderDetail(params.orderId);
  if (!detail) throw new Error("Order not found.");
  const { order, items } = detail;

  let courierName = params.manualCourierName?.trim() || "Manual Courier";
  let trackingNumber = params.manualTrackingNumber?.trim() || "";
  let trackingUrl = params.manualTrackingUrl?.trim() || null;

  if (params.courierCode !== "manual") {
    const totalWeightGrams = items.reduce(
      (s, i) => s + i.weightGrams * i.quantity,
      0
    );
    const booked = await bookLiveCourierShipment({
      courierCode: params.courierCode,
      orderNumber: order.orderNumber,
      recipientName: order.shippingAddress.recipientName,
      recipientPhoneE164: order.shippingAddress.phoneE164,
      city: order.shippingAddress.city,
      address: `${order.shippingAddress.streetAddress}, ${order.shippingAddress.area}`,
      codAmountPaisas: order.paymentMethod === "cod" ? order.totalPaisas : 0,
      weightGrams: totalWeightGrams,
      itemSummary: items.map((i) => `${i.productTitle} x${i.quantity}`).join(", "),
    });
    courierName = booked.courierName;
    trackingNumber = booked.trackingNumber;
    trackingUrl = booked.trackingUrl;
  } else if (!trackingNumber) {
    throw new Error("Tracking / Consignment number is required for manual dispatch.");
  }

  await db.transaction(async (tx) => {
    await tx.insert(shipments).values({
      orderId: order.id,
      courierCode: params.courierCode,
      courierName,
      trackingNumber,
      trackingUrl,
      status: "dispatched",
    });

    await tx
      .update(orders)
      .set({
        status: "shipped",
        fulfillmentStatus: "fulfilled",
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      actorUserId: params.actorUserId,
      fromStatus: order.status,
      toStatus: "shipped",
      note: `Dispatched via ${courierName} (Tracking: ${trackingNumber})`,
    });
  });

  await recordAuditLog({
    actorUserId: params.actorUserId,
    action: "order.shipped",
    entityType: "order",
    entityId: order.id,
    metadata: { courierCode: params.courierCode, courierName, trackingNumber },
  });

  await dispatchOrderNotification({
    orderId: order.id,
    userId: order.userId,
    customerPhoneE164: order.customerPhoneE164,
    eventType: "order.shipped",
    title: `Order ${order.orderNumber} has shipped`,
    message: `Your parcel was dispatched via ${courierName}. Tracking #: ${trackingNumber}`,
    linkHref: `/orders/${encodeURIComponent(order.orderNumber)}/confirmation?token=${encodeURIComponent(order.trackingToken)}`,
  });
}

export async function adminCancelOrder(params: {
  actorUserId: number;
  orderId: number;
  reason: string;
}): Promise<void> {
  const order = (
    await db.select().from(orders).where(eq(orders.id, params.orderId)).limit(1)
  )[0];
  if (!order) throw new Error("Order not found.");
  if (order.status === "cancelled") {
    throw new Error("Order is already cancelled.");
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const variantIds = Array.from(
    new Set(items.map((i) => i.variantId).filter((v): v is number => v !== null))
  ).sort((a, b) => a - b);

  await db.transaction(async (tx) => {
    if (variantIds.length > 0) {
      const lockedVariants = await tx
        .select()
        .from(productVariants)
        .where(inArray(productVariants.id, variantIds))
        .orderBy(asc(productVariants.id))
        .for("update");

      const variantMap = new Map(lockedVariants.map((v) => [v.id, v]));
      for (const item of items) {
        if (!item.variantId) continue;
        const variant = variantMap.get(item.variantId);
        if (!variant) continue;
        const restoredQty = variant.stockQuantity + item.quantity;
        variant.stockQuantity = restoredQty;

        await tx
          .update(productVariants)
          .set({ stockQuantity: restoredQty, updatedAt: new Date() })
          .where(eq(productVariants.id, variant.id));

        await tx.insert(inventoryMovements).values({
          variantId: variant.id,
          actorUserId: params.actorUserId,
          orderId: order.id,
          changeQuantity: item.quantity,
          balanceAfter: restoredQty,
          reason: "order_cancelled",
          note: `Stock restored on cancellation of ${order.orderNumber}`,
        });
      }
    }

    await tx
      .update(orders)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      actorUserId: params.actorUserId,
      fromStatus: order.status,
      toStatus: "cancelled",
      note: params.reason.trim() || "Order cancelled",
    });
  });

  await recordAuditLog({
    actorUserId: params.actorUserId,
    action: "order.cancelled",
    entityType: "order",
    entityId: order.id,
    metadata: { reason: params.reason },
  });

  await dispatchOrderNotification({
    orderId: order.id,
    userId: order.userId,
    customerPhoneE164: order.customerPhoneE164,
    eventType: "order.cancelled",
    title: `Order ${order.orderNumber} cancelled`,
    message: params.reason.trim() || "Your order has been cancelled.",
    linkHref: `/orders/${encodeURIComponent(order.orderNumber)}/confirmation?token=${encodeURIComponent(order.trackingToken)}`,
  });
}

export async function adminRecordRefund(params: {
  actorUserId: number;
  orderId: number;
  amountPaisas: number;
  reason: string;
  method: string;
  reference?: string;
}): Promise<void> {
  if (params.amountPaisas <= 0) {
    throw new Error("Refund amount must be greater than zero.");
  }

  const order = (
    await db.select().from(orders).where(eq(orders.id, params.orderId)).limit(1)
  )[0];
  if (!order) throw new Error("Order not found.");

  const existingRefunds = await db
    .select()
    .from(refunds)
    .where(eq(refunds.orderId, order.id));

  const alreadyRefunded = existingRefunds.reduce(
    (s, r) => s + r.amountPaisas,
    0
  );
  if (alreadyRefunded + params.amountPaisas > order.totalPaisas) {
    throw new Error(
      `Refund exceeds remaining refundable balance (${formatPKR(order.totalPaisas - alreadyRefunded)}).`
    );
  }

  const isFullRefund = alreadyRefunded + params.amountPaisas === order.totalPaisas;

  await db.transaction(async (tx) => {
    await tx.insert(refunds).values({
      orderId: order.id,
      actorUserId: params.actorUserId,
      amountPaisas: params.amountPaisas,
      reason: params.reason.trim(),
      method: params.method,
      reference: params.reference?.trim() || null,
    });

    await tx
      .update(orders)
      .set({
        paymentStatus: isFullRefund ? "refunded" : "partially_refunded",
        status: isFullRefund ? "refunded" : order.status,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      actorUserId: params.actorUserId,
      fromStatus: order.status,
      toStatus: isFullRefund ? "refunded" : order.status,
      note: `Refund of ${formatPKR(params.amountPaisas)} recorded (${params.reason.trim()})`,
    });
  });

  await recordAuditLog({
    actorUserId: params.actorUserId,
    action: "order.refunded",
    entityType: "order",
    entityId: order.id,
    metadata: {
      amountPaisas: params.amountPaisas,
      reason: params.reason,
      isFullRefund,
    },
  });
}
