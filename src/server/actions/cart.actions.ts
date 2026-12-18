"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { wishlists } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import {
  addItemToCart,
  applyDiscountCodeToCart,
  getOrCreateCartId,
  removeDiscountFromCart,
  updateCartItemQuantity,
} from "@/server/services/cart.service";

export async function addToCartAction(variantId: number, quantity = 1) {
  try {
    const user = await getCurrentUser();
    const { cartId } = await getOrCreateCartId(user?.id);
    const cart = await addItemToCart(cartId, variantId, quantity);
    revalidatePath("/", "layout");
    return { ok: true as const, cart };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not add item to cart.",
    };
  }
}

export async function updateCartQtyAction(variantId: number, quantity: number) {
  try {
    const user = await getCurrentUser();
    const { cartId } = await getOrCreateCartId(user?.id);
    const cart = await updateCartItemQuantity(cartId, variantId, quantity);
    revalidatePath("/", "layout");
    return { ok: true as const, cart };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not update cart.",
    };
  }
}

export async function applyCouponAction(code: string) {
  try {
    const user = await getCurrentUser();
    const { cartId } = await getOrCreateCartId(user?.id);
    const cart = await applyDiscountCodeToCart(cartId, code);
    revalidatePath("/", "layout");
    return { ok: true as const, cart };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Invalid discount code.",
    };
  }
}

export async function removeCouponAction() {
  try {
    const user = await getCurrentUser();
    const { cartId } = await getOrCreateCartId(user?.id);
    const cart = await removeDiscountFromCart(cartId);
    revalidatePath("/", "layout");
    return { ok: true as const, cart };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not remove coupon.",
    };
  }
}

export async function toggleWishlistAction(productId: number) {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false as const,
      requiresAuth: true as const,
      error: "Sign in to save items to your wishlist.",
    };
  }

  const existing = await db
    .select({ id: wishlists.id })
    .from(wishlists)
    .where(and(eq(wishlists.userId, user.id), eq(wishlists.productId, productId)))
    .limit(1);

  if (existing[0]) {
    await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
    revalidatePath("/", "layout");
    return { ok: true as const, wishlisted: false };
  }

  await db.insert(wishlists).values({ userId: user.id, productId });
  revalidatePath("/", "layout");
  return { ok: true as const, wishlisted: true };
}
