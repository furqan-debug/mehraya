import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import {
  formatPKR,
  formatPakistaniPhone,
  isValidPakistaniPhone,
  normalizePakistaniPhone,
  pkrToPaisas,
} from "@/lib/pakistan";
import { db, resetDbForTests } from "@/server/db";
import { runSeed } from "@/server/db/seed";
import {
  carts,
  orders,
  paymentProofs,
  productVariants,
  users,
} from "@/server/db/schema";
import {
  addItemToCart,
  applyDiscountCodeToCart,
} from "@/server/services/cart.service";
import {
  placeOrder,
  submitBankTransferProof,
} from "@/server/services/checkout.service";
import {
  adminCancelOrder,
  adminCreateShipment,
  adminReviewPaymentProof,
} from "@/server/services/order-admin.service";
import {
  bookLiveCourierShipment,
  calculateShippingQuote,
} from "@/server/integrations/couriers";
import { initiateOnlinePaymentSession } from "@/server/integrations/payments";
import { ulid } from "ulid";

describe("Pakistan Commerce Domain & Transactional Engine", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = "";
    process.env.PGLITE_DATA_DIR = "memory://";
    await resetDbForTests();
    await runSeed();
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("normalizes and validates Pakistani mobile numbers accurately", () => {
    expect(normalizePakistaniPhone("03001234567")).toBe("+923001234567");
    expect(normalizePakistaniPhone("0321-7654321")).toBe("+923217654321");
    expect(normalizePakistaniPhone("+92 333 9876543")).toBe("+923339876543");
    expect(normalizePakistaniPhone("923451112233")).toBe("+923451112233");
    expect(formatPakistaniPhone("+923001234567", "local")).toBe("0300-1234567");
    expect(isValidPakistaniPhone("03991234567")).toBe(false);
    expect(isValidPakistaniPhone("12345")).toBe(false);
  });

  it("formats PKR amounts deterministically from integer paisas", () => {
    expect(pkrToPaisas(4500)).toBe(450000);
    expect(formatPKR(450000)).toBe("Rs. 4,500");
    expect(formatPKR(450050)).toBe("Rs. 4,500.50");
  });

  it("calculates zone-based Pakistani shipping rates with free-shipping & weight slabs", async () => {
    const lahoreUnder = await calculateShippingQuote({
      city: "Lahore",
      province: "Punjab",
      subtotalPaisas: pkrToPaisas(2000),
      totalWeightGrams: 500,
    });
    expect(lahoreUnder.costPaisas).toBe(pkrToPaisas(150));

    const lahoreFree = await calculateShippingQuote({
      city: "Lahore",
      province: "Punjab",
      subtotalPaisas: pkrToPaisas(5500),
      totalWeightGrams: 500,
    });
    expect(lahoreFree.costPaisas).toBe(0);
    expect(lahoreFree.freeShippingApplied).toBe(true);

    const gilgitHeavy = await calculateShippingQuote({
      city: "Gilgit",
      province: "Gilgit-Baltistan",
      subtotalPaisas: pkrToPaisas(2000),
      totalWeightGrams: 2500, // 1.5kg above 1kg base -> ceil(1.5) = 2 extra kg * Rs.180 = Rs.360
    });
    expect(gilgitHeavy.costPaisas).toBe(pkrToPaisas(400 + 360));
  });

  it("executes transactional COD checkout with coupon, stock deduction, and atomic restoration on cancel", async () => {
    const [variant] = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.sku, "APP-OVR-CHR-M"))
      .limit(1);
    expect(variant).toBeDefined();
    const startingStock = variant.stockQuantity;

    const [cart] = await db
      .insert(carts)
      .values({ publicId: ulid(), status: "active" })
      .returning();

    await addItemToCart(cart.id, variant.id, 2);
    await applyDiscountCodeToCart(cart.id, "WELCOME10");

    const placed = await placeOrder({
      cartId: cart.id,
      userId: null,
      input: {
        customerName: "Bilal Ahmed",
        customerEmail: "bilal@example.pk",
        customerPhone: "0300-4455667",
        province: "Punjab",
        city: "Lahore",
        area: "DHA Phase 5",
        streetAddress: "House 42, Street 7",
        landmark: "Near Sector K Commercial",
        postalCode: "54792",
        paymentMethod: "cod",
        customerNote: "Call before delivery",
      },
    });

    expect(placed.orderNumber).toMatch(/^ORD-/);

    // Stock should have decreased by 2
    const [afterOrderVariant] = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.id, variant.id))
      .limit(1);
    expect(afterOrderVariant.stockQuantity).toBe(startingStock - 2);

    // Admin cancels order -> stock must be restored atomically
    const [admin] = await db
      .select()
      .from(users)
      .where(eq(users.role, "super_admin"))
      .limit(1);

    await adminCancelOrder({
      actorUserId: admin.id,
      orderId: placed.orderId,
      reason: "Customer requested cancellation",
    });

    const [restoredVariant] = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.id, variant.id))
      .limit(1);
    expect(restoredVariant.stockQuantity).toBe(startingStock);
  });

  it("supports Bank Transfer receipt upload, admin verification, and manual dispatch", async () => {
    const [variant] = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.sku, "ACC-CRD-OBS"))
      .limit(1);

    const [cart] = await db
      .insert(carts)
      .values({ publicId: ulid(), status: "active" })
      .returning();
    await addItemToCart(cart.id, variant.id, 1);

    const placed = await placeOrder({
      cartId: cart.id,
      userId: null,
      input: {
        customerName: "Sana Tariq",
        customerEmail: "sana@example.pk",
        customerPhone: "+92 321 9988776",
        province: "Sindh",
        city: "Karachi",
        area: "Clifton Block 4",
        streetAddress: "Apt 12, Marine View",
        paymentMethod: "bank_transfer",
      },
    });

    await submitBankTransferProof({
      orderNumber: placed.orderNumber,
      trackingToken: placed.trackingToken,
      bankAccountId: null,
      payerName: "Sana Tariq",
      transactionReference: "RAAST-99881122",
      receiptUrl: "/uploads/receipts/sample-receipt.png",
    });

    const [proof] = await db
      .select()
      .from(paymentProofs)
      .where(eq(paymentProofs.orderId, placed.orderId))
      .limit(1);
    expect(proof.status).toBe("pending");

    const [admin] = await db
      .select()
      .from(users)
      .where(eq(users.role, "super_admin"))
      .limit(1);

    await adminReviewPaymentProof({
      actorUserId: admin.id,
      proofId: proof.id,
      decision: "verified",
      reviewNote: "Verified on Meezan statement",
    });

    const [verifiedOrder] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, placed.orderId))
      .limit(1);
    expect(verifiedOrder.paymentStatus).toBe("paid");
    expect(verifiedOrder.status).toBe("confirmed");

    await adminCreateShipment({
      actorUserId: admin.id,
      orderId: placed.orderId,
      courierCode: "manual",
      manualCourierName: "TCS Express",
      manualTrackingNumber: "TCS-77889900",
    });

    const [shippedOrder] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, placed.orderId))
      .limit(1);
    expect(shippedOrder.status).toBe("shipped");
    expect(shippedOrder.fulfillmentStatus).toBe("fulfilled");
  });

  it("refuses to simulate unconfigured payment gateways or courier APIs", async () => {
    await expect(
      initiateOnlinePaymentSession("safepay", {
        orderNumber: "ORD-TEST-1",
        amountPaisas: pkrToPaisas(1000),
        customerEmail: "test@example.pk",
        customerPhoneE164: "+923001234567",
        returnUrl: "http://localhost:3000/return",
        cancelUrl: "http://localhost:3000/cancel",
      })
    ).rejects.toThrow(/not configured/i);

    await expect(
      bookLiveCourierShipment({
        courierCode: "postex",
        orderNumber: "ORD-TEST-1",
        recipientName: "Test",
        recipientPhoneE164: "+923001234567",
        city: "Lahore",
        address: "Gulberg III",
        codAmountPaisas: pkrToPaisas(1000),
        weightGrams: 500,
        itemSummary: "Item x1",
      })
    ).rejects.toThrow(/not configured/i);
  });
});
