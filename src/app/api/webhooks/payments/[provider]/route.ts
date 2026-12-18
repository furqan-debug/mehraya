import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import {
  orders,
  orderStatusHistory,
  paymentTransactions,
} from "@/server/db/schema";
import {
  verifyPayFastValidationHash,
  verifySafepayWebhookSignature,
} from "@/server/integrations/payments";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const rawBody = await request.text();

  if (provider === "safepay") {
    const signature = request.headers.get("x-sfpy-signature");
    const valid = await verifySafepayWebhookSignature(rawBody, signature);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid Safepay webhook signature." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      data?: {
        notification?: {
          metadata?: { order_id?: string };
          state?: string;
          tracker?: string;
        };
      };
    };

    const orderNumber = payload.data?.notification?.metadata?.order_id;
    const state = payload.data?.notification?.state;
    if (orderNumber && state === "PAID") {
      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, orderNumber))
        .limit(1);
      if (order && order.paymentStatus !== "paid") {
        await db.transaction(async (tx) => {
          await tx
            .update(orders)
            .set({
              paymentStatus: "paid",
              status: "confirmed",
              updatedAt: new Date(),
            })
            .where(eq(orders.id, order.id));
          await tx
            .update(paymentTransactions)
            .set({
              status: "paid",
              rawPayload: payload as unknown as Record<string, unknown>,
              updatedAt: new Date(),
            })
            .where(eq(paymentTransactions.orderId, order.id));
          await tx.insert(orderStatusHistory).values({
            orderId: order.id,
            actorUserId: null,
            fromStatus: order.status,
            toStatus: "confirmed",
            note: "Payment confirmed via Safepay webhook",
          });
        });
      }
    }
    return NextResponse.json({ received: true });
  }

  if (provider === "payfast") {
    const form = new URLSearchParams(rawBody);
    const basketId = form.get("basket_id") || "";
    const errCode = form.get("err_code") || "";
    const validationHash = form.get("validation_hash");

    const valid = await verifyPayFastValidationHash({
      basketId,
      errCode,
      validationHash,
    });
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid PayFast validation hash." },
        { status: 401 }
      );
    }

    if (basketId && errCode === "000") {
      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, basketId))
        .limit(1);
      if (order && order.paymentStatus !== "paid") {
        await db.transaction(async (tx) => {
          await tx
            .update(orders)
            .set({
              paymentStatus: "paid",
              status: "confirmed",
              updatedAt: new Date(),
            })
            .where(eq(orders.id, order.id));
          await tx
            .update(paymentTransactions)
            .set({
              status: "paid",
              rawPayload: Object.fromEntries(form.entries()),
              updatedAt: new Date(),
            })
            .where(eq(paymentTransactions.orderId, order.id));
          await tx.insert(orderStatusHistory).values({
            orderId: order.id,
            actorUserId: null,
            fromStatus: order.status,
            toStatus: "confirmed",
            note: "Payment confirmed via PayFast callback",
          });
        });
      }
    }
    return NextResponse.json({ received: true });
  }

  return NextResponse.json({ error: "Unknown payment provider." }, { status: 404 });
}
