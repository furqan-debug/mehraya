import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import {
  bankAccounts,
  cartItems,
  carts,
  discounts,
  inventoryMovements,
  orderItems,
  orders,
  orderStatusHistory,
  paymentProofs,
  paymentTransactions,
  productImages,
  products,
  productVariants,
  shipments,
  type OrderStatus,
  type PaymentMethod,
  type ShippingAddressSnapshot,
} from "@/server/db/schema";
import {
  formatPKR,
  normalizePakistaniPhone,
  pakistaniPhoneSchema,
} from "@/lib/pakistan";
import { generateSecureToken } from "@/server/security/crypto";
import {
  getBankTransferPolicy,
  getCodPolicy,
} from "@/server/integrations/config.service";
import { calculateShippingQuote } from "@/server/integrations/couriers";
import {
  initiateOnlinePaymentSession,
  listOnlinePaymentGatewayStatuses,
  type OnlinePaymentProviderCode,
} from "@/server/integrations/payments";
import { dispatchOrderNotification } from "@/server/integrations/notifications";
import { evaluateDiscountEligibility } from "./cart.service";

export const checkoutInputSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required"),
  customerEmail: z.string().trim().email("Valid email address is required"),
  customerPhone: pakistaniPhoneSchema,
  province: z.string().trim().min(2, "Province is required"),
  city: z.string().trim().min(2, "City is required"),
  area: z.string().trim().min(2, "Area / Sector / Phase is required"),
  streetAddress: z.string().trim().min(4, "Street / House address is required"),
  landmark: z.string().trim().optional().nullable(),
  postalCode: z.string().trim().optional().nullable(),
  paymentMethod: z.enum(["cod", "bank_transfer", "safepay", "payfast"]),
  customerNote: z.string().trim().max(500).optional().nullable(),
});

export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${y}${m}${d}-${suffix}`;
}

export interface PlaceOrderResult {
  orderId: number;
  orderNumber: string;
  trackingToken: string;
  totalPaisas: number;
  paymentMethod: PaymentMethod;
  redirectUrl: string;
}

/**
 * Server-enforced transactional checkout engine.
 * - Deadlock-free row locks (`ORDER BY id ASC FOR UPDATE`) on product variants.
 * - Recomputes every price, coupon, city shipping rate, and COD fee from DB truth.
 * - Releases all DB locks before calling external payment gateways or notifications.
 */
export async function placeOrder(params: {
  cartId: number;
  userId: number | null;
  input: CheckoutInput;
}): Promise<PlaceOrderResult> {
  const parsed = checkoutInputSchema.parse(params.input);

  // Pre-validate payment method configuration outside DB transaction
  const [codPolicy, bankPolicy, onlineGateways] = await Promise.all([
    getCodPolicy(),
    getBankTransferPolicy(),
    listOnlinePaymentGatewayStatuses(),
  ]);

  if (parsed.paymentMethod === "cod" && !codPolicy.enabled) {
    throw new Error("Cash on Delivery is currently disabled.");
  }
  if (parsed.paymentMethod === "bank_transfer" && !bankPolicy.enabled) {
    throw new Error("Bank Transfer is currently disabled.");
  }
  if (
    parsed.paymentMethod === "safepay" ||
    parsed.paymentMethod === "payfast"
  ) {
    const gw = onlineGateways.find((g) => g.code === parsed.paymentMethod);
    if (!gw || !gw.isEnabled || !gw.isConfigured) {
      throw new Error(
        `${gw?.displayName ?? parsed.paymentMethod} is not configured yet. Please select Cash on Delivery or Bank Transfer.`
      );
    }
  }

  // Load cart items & discount outside the lock first to know which variants to lock
  const cartRow = (
    await db
      .select()
      .from(carts)
      .where(and(eq(carts.id, params.cartId), eq(carts.status, "active")))
      .limit(1)
  )[0];

  if (!cartRow) {
    throw new Error("Active shopping cart not found.");
  }

  const rawCartItems = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.cartId, cartRow.id));

  if (rawCartItems.length === 0) {
    throw new Error("Your cart is empty.");
  }

  const variantIdsSorted = Array.from(
    new Set(rawCartItems.map((i) => i.variantId))
  ).sort((a, b) => a - b);

  // Pre-fetch shipping quote candidate based on city/province (finalized inside tx with live subtotal & weight)
  const createdOrder = await db.transaction(async (tx) => {
    // 1. Lock variants in deterministic ascending ID order (prevents deadlocks)
    const lockedVariants = await tx
      .select()
      .from(productVariants)
      .where(inArray(productVariants.id, variantIdsSorted))
      .orderBy(asc(productVariants.id))
      .for("update");

    const variantMap = new Map(lockedVariants.map((v) => [v.id, v]));
    const productIds = Array.from(
      new Set(lockedVariants.map((v) => v.productId))
    );

    const [productRows, imageRows] = await Promise.all([
      tx.select().from(products).where(inArray(products.id, productIds)),
      tx
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
    ]);

    const productMap = new Map(productRows.map((p) => [p.id, p]));

    let subtotalPaisas = 0;
    let totalWeightGrams = 0;

    const preparedLines: Array<{
      productId: number;
      variantId: number;
      productTitle: string;
      variantTitle: string;
      sku: string;
      imageUrl: string | null;
      quantity: number;
      unitPricePaisas: number;
      lineTotalPaisas: number;
      weightGrams: number;
      newStockQuantity: number;
    }> = [];

    for (const ci of rawCartItems) {
      const variant = variantMap.get(ci.variantId);
      if (!variant || !variant.isActive) {
        throw new Error("One or more items in your cart are no longer available.");
      }
      const product = productMap.get(variant.productId);
      if (!product || product.status !== "active" || product.deletedAt) {
        throw new Error(`Product "${variant.title}" is no longer available.`);
      }
      if (variant.stockQuantity < ci.quantity) {
        throw new Error(
          `Insufficient stock for ${product.title} (${variant.title}). Only ${variant.stockQuantity} left.`
        );
      }

      const lineTotalPaisas = variant.pricePaisas * ci.quantity;
      subtotalPaisas += lineTotalPaisas;
      totalWeightGrams += variant.weightGrams * ci.quantity;

      const primaryImg = imageRows.find((i) => i.productId === product.id);
      preparedLines.push({
        productId: product.id,
        variantId: variant.id,
        productTitle: product.title,
        variantTitle: variant.title,
        sku: variant.sku,
        imageUrl: primaryImg?.url ?? null,
        quantity: ci.quantity,
        unitPricePaisas: variant.pricePaisas,
        lineTotalPaisas,
        weightGrams: variant.weightGrams,
        newStockQuantity: variant.stockQuantity - ci.quantity,
      });
    }

    // 2. Evaluate coupon strictly server-side
    let discountPaisas = 0;
    let discountCode: string | null = null;
    let appliedDiscountId: number | null = null;
    let freeShippingByCoupon = false;

    if (cartRow.discountId) {
      const dRows = await tx
        .select()
        .from(discounts)
        .where(eq(discounts.id, cartRow.discountId))
        .for("update")
        .limit(1);
      if (dRows[0]) {
        const evalRes = evaluateDiscountEligibility(dRows[0], subtotalPaisas);
        if (evalRes.valid) {
          discountPaisas = evalRes.discountPaisas;
          discountCode = dRows[0].code;
          appliedDiscountId = dRows[0].id;
          freeShippingByCoupon = evalRes.freeShipping;
        }
      }
    }

    // 3. Calculate Pakistani zone shipping rate server-side
    const quote = await calculateShippingQuote({
      city: parsed.city,
      province: parsed.province,
      subtotalPaisas: subtotalPaisas - discountPaisas,
      totalWeightGrams,
      executor: tx,
    });
    const shippingPaisas = freeShippingByCoupon ? 0 : quote.costPaisas;

    // 4. COD policy & surcharge check
    let codFeePaisas = 0;
    const preCodTotal = Math.max(
      0,
      subtotalPaisas - discountPaisas + shippingPaisas
    );

    if (parsed.paymentMethod === "cod") {
      if (
        codPolicy.maxOrderPaisas !== null &&
        preCodTotal > codPolicy.maxOrderPaisas
      ) {
        throw new Error(
          `Cash on Delivery is available for orders up to ${formatPKR(codPolicy.maxOrderPaisas)}. Please select Bank Transfer or Online Payment.`
        );
      }
      codFeePaisas = codPolicy.feePaisas;
    }

    const totalPaisas = preCodTotal + codFeePaisas;

    const initialStatus: OrderStatus =
      parsed.paymentMethod === "cod"
        ? codPolicy.requirePhoneConfirmation
          ? "pending_confirmation"
          : "confirmed"
        : "awaiting_payment";

    const orderNumber = generateOrderNumber();
    const trackingToken = generateSecureToken(20);

    const addressSnapshot: ShippingAddressSnapshot = {
      recipientName: parsed.customerName,
      phoneE164: parsed.customerPhone,
      province: parsed.province,
      city: parsed.city,
      area: parsed.area,
      streetAddress: parsed.streetAddress,
      landmark: parsed.landmark || null,
      postalCode: parsed.postalCode || null,
    };

    // 5. Insert Order
    const [order] = await tx
      .insert(orders)
      .values({
        orderNumber,
        trackingToken,
        userId: params.userId,
        customerEmail: parsed.customerEmail.toLowerCase(),
        customerName: parsed.customerName,
        customerPhoneE164: parsed.customerPhone,
        status: initialStatus,
        paymentMethod: parsed.paymentMethod,
        paymentStatus: "unpaid",
        fulfillmentStatus: "unfulfilled",
        currency: "PKR",
        subtotalPaisas,
        discountPaisas,
        discountCode,
        discountId: appliedDiscountId,
        shippingPaisas,
        shippingMethodName: freeShippingByCoupon
          ? `${quote.rateName} (Free via Coupon)`
          : quote.freeShippingApplied
            ? `${quote.rateName} (Free Shipping)`
            : quote.rateName,
        codFeePaisas,
        totalPaisas,
        shippingAddress: addressSnapshot,
        customerNote: parsed.customerNote || null,
      })
      .returning();

    // 6. Insert Order Items + Decrement Stock + Inventory Ledger
    for (const line of preparedLines) {
      await tx.insert(orderItems).values({
        orderId: order.id,
        productId: line.productId,
        variantId: line.variantId,
        productTitle: line.productTitle,
        variantTitle: line.variantTitle,
        sku: line.sku,
        imageUrl: line.imageUrl,
        quantity: line.quantity,
        unitPricePaisas: line.unitPricePaisas,
        lineTotalPaisas: line.lineTotalPaisas,
        weightGrams: line.weightGrams,
      });

      await tx
        .update(productVariants)
        .set({
          stockQuantity: line.newStockQuantity,
          updatedAt: new Date(),
        })
        .where(eq(productVariants.id, line.variantId));

      await tx.insert(inventoryMovements).values({
        variantId: line.variantId,
        actorUserId: params.userId,
        orderId: order.id,
        changeQuantity: -line.quantity,
        balanceAfter: line.newStockQuantity,
        reason: "order_reserved",
        note: `Reserved for order ${orderNumber}`,
      });
    }

    // 7. Status History & Payment Transaction
    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      actorUserId: params.userId,
      fromStatus: null,
      toStatus: initialStatus,
      note: `Order placed via ${parsed.paymentMethod.toUpperCase()}`,
    });

    await tx.insert(paymentTransactions).values({
      orderId: order.id,
      provider: parsed.paymentMethod,
      amountPaisas: totalPaisas,
      currency: "PKR",
      status: "pending",
    });

    // 8. Increment discount usage & mark cart converted
    if (appliedDiscountId) {
      await tx
        .update(discounts)
        .set({
          usedCount: sql`${discounts.usedCount} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(discounts.id, appliedDiscountId));
    }

    await tx
      .update(carts)
      .set({ status: "converted", updatedAt: new Date() })
      .where(eq(carts.id, cartRow.id));

    return order;
  });

  // Outside DB transaction: initiate hosted online payment session if applicable
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  const confirmationPath = `/orders/${encodeURIComponent(createdOrder.orderNumber)}/confirmation?token=${encodeURIComponent(createdOrder.trackingToken)}`;
  let redirectUrl = confirmationPath;

  if (
    parsed.paymentMethod === "safepay" ||
    parsed.paymentMethod === "payfast"
  ) {
    const session = await initiateOnlinePaymentSession(
      parsed.paymentMethod as OnlinePaymentProviderCode,
      {
        orderNumber: createdOrder.orderNumber,
        amountPaisas: createdOrder.totalPaisas,
        customerEmail: createdOrder.customerEmail,
        customerPhoneE164: createdOrder.customerPhoneE164,
        returnUrl: `${appUrl}/api/payments/${parsed.paymentMethod}/callback?order=${encodeURIComponent(createdOrder.orderNumber)}&token=${encodeURIComponent(createdOrder.trackingToken)}`,
        cancelUrl: `${appUrl}${confirmationPath}&payment=cancelled`,
      }
    );

    await db
      .update(paymentTransactions)
      .set({
        providerReference: session.providerReference,
        updatedAt: new Date(),
      })
      .where(eq(paymentTransactions.orderId, createdOrder.id));

    redirectUrl = session.checkoutUrl;
  }

  // Dispatch Order Confirmation notification (In-App + configured WhatsApp/SMS)
  await dispatchOrderNotification({
    orderId: createdOrder.id,
    userId: createdOrder.userId,
    customerPhoneE164: createdOrder.customerPhoneE164,
    eventType: "order.placed",
    title: `Order ${createdOrder.orderNumber} received`,
    message:
      parsed.paymentMethod === "bank_transfer"
        ? `Your order total is ${formatPKR(createdOrder.totalPaisas)}. Please upload your Bank Transfer / Raast receipt to complete verification.`
        : `Thank you! Your order for ${formatPKR(createdOrder.totalPaisas)} has been placed and is being processed.`,
    linkHref: confirmationPath,
  });

  return {
    orderId: createdOrder.id,
    orderNumber: createdOrder.orderNumber,
    trackingToken: createdOrder.trackingToken,
    totalPaisas: createdOrder.totalPaisas,
    paymentMethod: parsed.paymentMethod,
    redirectUrl,
  };
}

export async function submitBankTransferProof(params: {
  orderNumber: string;
  trackingToken?: string;
  userId?: number | null;
  bankAccountId: number | null;
  payerName: string;
  transactionReference: string;
  receiptUrl: string;
}): Promise<void> {
  const orderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, params.orderNumber))
    .limit(1);

  const order = orderRows[0];
  if (!order) throw new Error("Order not found.");

  const authorizedByToken =
    params.trackingToken && order.trackingToken === params.trackingToken;
  const authorizedByUser =
    params.userId && order.userId && order.userId === params.userId;

  if (!authorizedByToken && !authorizedByUser) {
    throw new Error("You are not authorized to submit payment proof for this order.");
  }

  if (order.paymentMethod !== "bank_transfer") {
    throw new Error("This order does not use Bank Transfer payment.");
  }

  if (order.paymentStatus === "paid") {
    throw new Error("Payment for this order is already verified.");
  }

  await db.transaction(async (tx) => {
    await tx.insert(paymentProofs).values({
      orderId: order.id,
      bankAccountId: params.bankAccountId,
      payerName: params.payerName.trim(),
      transactionReference: params.transactionReference.trim(),
      amountPaisas: order.totalPaisas,
      receiptUrl: params.receiptUrl,
      status: "pending",
    });

    const prevStatus = order.status;
    await tx
      .update(orders)
      .set({
        status: "awaiting_payment_verification",
        paymentStatus: "submitted_for_verification",
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      actorUserId: params.userId ?? null,
      fromStatus: prevStatus,
      toStatus: "awaiting_payment_verification",
      note: `Bank transfer receipt submitted (TID: ${params.transactionReference.trim()})`,
    });
  });

  await dispatchOrderNotification({
    orderId: order.id,
    userId: order.userId,
    customerPhoneE164: order.customerPhoneE164,
    eventType: "payment.proof_submitted",
    title: `Transfer receipt received for ${order.orderNumber}`,
    message: `We received your payment reference (${params.transactionReference.trim()}). Our team will verify it shortly.`,
    linkHref: `/orders/${encodeURIComponent(order.orderNumber)}/confirmation?token=${encodeURIComponent(order.trackingToken)}`,
  });
}

export async function getOrderByNumberForCustomer(params: {
  orderNumber: string;
  trackingToken?: string | null;
  phoneRaw?: string | null;
  userId?: number | null;
}) {
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, params.orderNumber.trim().toUpperCase()))
    .limit(1);

  const order = rows[0];
  if (!order) return null;

  const byToken =
    params.trackingToken && order.trackingToken === params.trackingToken;
  const byUser = params.userId && order.userId === params.userId;
  const byPhone =
    params.phoneRaw &&
    normalizePakistaniPhone(params.phoneRaw) === order.customerPhoneE164;

  if (!byToken && !byUser && !byPhone) {
    return null;
  }

  const [items, history, orderShipments, proofs, activeBanks] =
    await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, order.id))
        .orderBy(desc(orderStatusHistory.createdAt)),
      db.select().from(shipments).where(eq(shipments.orderId, order.id)),
      db
        .select()
        .from(paymentProofs)
        .where(eq(paymentProofs.orderId, order.id))
        .orderBy(desc(paymentProofs.createdAt)),
      db
        .select()
        .from(bankAccounts)
        .where(eq(bankAccounts.isActive, true))
        .orderBy(asc(bankAccounts.sortOrder)),
    ]);

  return {
    order,
    items,
    history,
    shipments: orderShipments,
    paymentProofs: proofs,
    bankAccounts: activeBanks,
  };
}
