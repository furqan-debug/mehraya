"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { getOrCreateCartId } from "@/server/services/cart.service";
import {
  placeOrder,
  submitBankTransferProof,
  type CheckoutInput,
} from "@/server/services/checkout.service";

export async function placeOrderAction(input: CheckoutInput) {
  try {
    const user = await getCurrentUser();
    const { cartId } = await getOrCreateCartId(user?.id);
    const result = await placeOrder({
      cartId,
      userId: user?.id ?? null,
      input,
    });
    revalidatePath("/", "layout");
    return { ok: true as const, ...result };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Unable to place order. Please review your details.",
    };
  }
}

export async function submitBankProofAction(input: {
  orderNumber: string;
  trackingToken?: string;
  bankAccountId: number | null;
  payerName: string;
  transactionReference: string;
  receiptUrl: string;
}) {
  try {
    const user = await getCurrentUser();
    await submitBankTransferProof({
      ...input,
      userId: user?.id ?? null,
    });
    revalidatePath(`/orders/${input.orderNumber}/confirmation`);
    revalidatePath("/account/orders");
    revalidatePath("/admin/payments/verifications");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Could not submit payment proof.",
    };
  }
}
