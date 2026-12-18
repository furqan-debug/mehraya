import { cookies } from "next/headers";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { ulid } from "ulid";
import { db } from "@/server/db";
import {
  cartItems,
  carts,
  discounts,
  productImages,
  products,
  productVariants,
  type DiscountType,
} from "@/server/db/schema";

export const CART_COOKIE_NAME = "mh_cart";

export interface HydratedCartItem {
  id: number;
  variantId: number;
  productId: number;
  productSlug: string;
  productTitle: string;
  variantTitle: string;
  sku: string;
  imageUrl: string | null;
  unitPricePaisas: number;
  compareAtPricePaisas: number | null;
  lineTotalPaisas: number;
  quantity: number;
  availableStock: number;
  weightGrams: number;
}

export interface HydratedCart {
  id: number;
  publicId: string;
  items: HydratedCartItem[];
  itemCount: number;
  subtotalPaisas: number;
  discountPaisas: number;
  discountCode: string | null;
  discountType: DiscountType | null;
  freeShippingByCoupon: boolean;
  totalWeightGrams: number;
}

/**
 * Pure server-side discount calculation engine.
 */
export function evaluateDiscountEligibility(
  discount: typeof discounts.$inferSelect,
  subtotalPaisas: number,
  now = new Date()
): {
  valid: boolean;
  reason?: string;
  discountPaisas: number;
  freeShipping: boolean;
} {
  if (!discount.isActive) {
    return {
      valid: false,
      reason: "This discount code is no longer active.",
      discountPaisas: 0,
      freeShipping: false,
    };
  }
  if (discount.startsAt && discount.startsAt > now) {
    return {
      valid: false,
      reason: "This discount code is not active yet.",
      discountPaisas: 0,
      freeShipping: false,
    };
  }
  if (discount.expiresAt && discount.expiresAt < now) {
    return {
      valid: false,
      reason: "This discount code has expired.",
      discountPaisas: 0,
      freeShipping: false,
    };
  }
  if (
    discount.usageLimit !== null &&
    discount.usedCount >= discount.usageLimit
  ) {
    return {
      valid: false,
      reason: "This discount code has reached its redemption limit.",
      discountPaisas: 0,
      freeShipping: false,
    };
  }
  if (subtotalPaisas < discount.minOrderPaisas) {
    const minPkr = Math.ceil(discount.minOrderPaisas / 100);
    return {
      valid: false,
      reason: `Minimum order of Rs. ${minPkr.toLocaleString("en-PK")} required for this code.`,
      discountPaisas: 0,
      freeShipping: false,
    };
  }

  if (discount.type === "free_shipping") {
    return { valid: true, discountPaisas: 0, freeShipping: true };
  }

  let computed = 0;
  if (discount.type === "percentage") {
    computed = Math.round((subtotalPaisas * discount.value) / 100);
    if (discount.maxDiscountPaisas !== null) {
      computed = Math.min(computed, discount.maxDiscountPaisas);
    }
  } else if (discount.type === "fixed_amount") {
    computed = discount.value;
  }

  return {
    valid: true,
    discountPaisas: Math.min(subtotalPaisas, Math.max(0, computed)),
    freeShipping: false,
  };
}

export async function getOrCreateCartId(
  userId?: number | null
): Promise<{ cartId: number; publicId: string }> {
  let cookiePublicId: string | undefined;
  try {
    const cookieStore = await cookies();
    cookiePublicId = cookieStore.get(CART_COOKIE_NAME)?.value;
  } catch {
    // Outside request context
  }

  if (cookiePublicId) {
    const existing = await db
      .select()
      .from(carts)
      .where(
        and(eq(carts.publicId, cookiePublicId), eq(carts.status, "active"))
      )
      .limit(1);

    if (existing[0]) {
      if (userId && !existing[0].userId) {
        await db
          .update(carts)
          .set({ userId, updatedAt: new Date() })
          .where(eq(carts.id, existing[0].id));
      }
      return { cartId: existing[0].id, publicId: existing[0].publicId };
    }
  }

  if (userId) {
    const userCart = await db
      .select()
      .from(carts)
      .where(and(eq(carts.userId, userId), eq(carts.status, "active")))
      .orderBy(desc(carts.updatedAt))
      .limit(1);

    if (userCart[0]) {
      try {
        const cookieStore = await cookies();
        cookieStore.set(CART_COOKIE_NAME, userCart[0].publicId, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 60 * 60 * 24 * 30,
        });
      } catch {
        // Ignore outside request context
      }
      return { cartId: userCart[0].id, publicId: userCart[0].publicId };
    }
  }

  const publicId = ulid();
  const [created] = await db
    .insert(carts)
    .values({
      publicId,
      userId: userId ?? null,
      status: "active",
    })
    .returning({ id: carts.id, publicId: carts.publicId });

  try {
    const cookieStore = await cookies();
    cookieStore.set(CART_COOKIE_NAME, created.publicId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  } catch {
    // Ignore outside request context
  }

  return { cartId: created.id, publicId: created.publicId };
}

export async function getHydratedCartById(
  cartId: number
): Promise<HydratedCart | null> {
  const cartRows = await db
    .select()
    .from(carts)
    .where(and(eq(carts.id, cartId), eq(carts.status, "active")))
    .limit(1);

  const cart = cartRows[0];
  if (!cart) return null;

  const rawItems = await db
    .select({
      id: cartItems.id,
      quantity: cartItems.quantity,
      variantId: productVariants.id,
      sku: productVariants.sku,
      variantTitle: productVariants.title,
      pricePaisas: productVariants.pricePaisas,
      compareAtPricePaisas: productVariants.compareAtPricePaisas,
      stockQuantity: productVariants.stockQuantity,
      weightGrams: productVariants.weightGrams,
      productId: products.id,
      productSlug: products.slug,
      productTitle: products.title,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(eq(cartItems.cartId, cart.id))
    .orderBy(asc(cartItems.createdAt));

  const productIds = Array.from(new Set(rawItems.map((i) => i.productId)));
  const imgs =
    productIds.length > 0
      ? await db
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, productIds))
          .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder))
      : [];

  const items: HydratedCartItem[] = rawItems.map((row) => {
    const img = imgs.find((i) => i.productId === row.productId);
    return {
      id: row.id,
      variantId: row.variantId,
      productId: row.productId,
      productSlug: row.productSlug,
      productTitle: row.productTitle,
      variantTitle: row.variantTitle,
      sku: row.sku,
      imageUrl: img?.url ?? null,
      unitPricePaisas: row.pricePaisas,
      compareAtPricePaisas: row.compareAtPricePaisas,
      lineTotalPaisas: row.pricePaisas * row.quantity,
      quantity: row.quantity,
      availableStock: row.stockQuantity,
      weightGrams: row.weightGrams,
    };
  });

  const subtotalPaisas = items.reduce((s, i) => s + i.lineTotalPaisas, 0);
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);
  const totalWeightGrams = items.reduce(
    (s, i) => s + i.weightGrams * i.quantity,
    0
  );

  let discountPaisas = 0;
  let discountCode: string | null = null;
  let discountType: DiscountType | null = null;
  let freeShippingByCoupon = false;

  if (cart.discountId && subtotalPaisas > 0) {
    const dRows = await db
      .select()
      .from(discounts)
      .where(eq(discounts.id, cart.discountId))
      .limit(1);
    if (dRows[0]) {
      const evalRes = evaluateDiscountEligibility(dRows[0], subtotalPaisas);
      if (evalRes.valid) {
        discountPaisas = evalRes.discountPaisas;
        discountCode = dRows[0].code;
        discountType = dRows[0].type;
        freeShippingByCoupon = evalRes.freeShipping;
      }
    }
  }

  return {
    id: cart.id,
    publicId: cart.publicId,
    items,
    itemCount,
    subtotalPaisas,
    discountPaisas,
    discountCode,
    discountType,
    freeShippingByCoupon,
    totalWeightGrams,
  };
}

export async function getCurrentCart(
  userId?: number | null
): Promise<HydratedCart> {
  const { cartId } = await getOrCreateCartId(userId);
  const hydrated = await getHydratedCartById(cartId);
  if (hydrated) return hydrated;
  return {
    id: cartId,
    publicId: "",
    items: [],
    itemCount: 0,
    subtotalPaisas: 0,
    discountPaisas: 0,
    discountCode: null,
    discountType: null,
    freeShippingByCoupon: false,
    totalWeightGrams: 0,
  };
}

export async function addItemToCart(
  cartId: number,
  variantId: number,
  quantity = 1
): Promise<HydratedCart> {
  if (quantity < 1) throw new Error("Quantity must be at least 1.");

  const vRows = await db
    .select()
    .from(productVariants)
    .where(
      and(eq(productVariants.id, variantId), eq(productVariants.isActive, true))
    )
    .limit(1);

  const variant = vRows[0];
  if (!variant) throw new Error("Selected product variant is unavailable.");

  const existing = await db
    .select()
    .from(cartItems)
    .where(
      and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId))
    )
    .limit(1);

  const nextQty = (existing[0]?.quantity ?? 0) + quantity;
  if (nextQty > variant.stockQuantity) {
    throw new Error(
      variant.stockQuantity === 0
        ? "This item is currently out of stock."
        : `Only ${variant.stockQuantity} unit(s) available in stock.`
    );
  }

  if (existing[0]) {
    await db
      .update(cartItems)
      .set({ quantity: nextQty, updatedAt: new Date() })
      .where(eq(cartItems.id, existing[0].id));
  } else {
    await db.insert(cartItems).values({
      cartId,
      variantId,
      quantity: nextQty,
    });
  }

  await db
    .update(carts)
    .set({ updatedAt: new Date() })
    .where(eq(carts.id, cartId));

  return (await getHydratedCartById(cartId))!;
}

export async function updateCartItemQuantity(
  cartId: number,
  variantId: number,
  quantity: number
): Promise<HydratedCart> {
  if (quantity <= 0) {
    await db
      .delete(cartItems)
      .where(
        and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId))
      );
    return (await getHydratedCartById(cartId))!;
  }

  const vRows = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.id, variantId))
    .limit(1);

  const variant = vRows[0];
  if (!variant) throw new Error("Variant not found.");
  if (quantity > variant.stockQuantity) {
    throw new Error(`Only ${variant.stockQuantity} unit(s) available.`);
  }

  await db
    .update(cartItems)
    .set({ quantity, updatedAt: new Date() })
    .where(
      and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId))
    );

  return (await getHydratedCartById(cartId))!;
}

export async function applyDiscountCodeToCart(
  cartId: number,
  rawCode: string
): Promise<HydratedCart> {
  const code = rawCode.trim().toUpperCase();
  if (!code) throw new Error("Enter a discount code.");

  const cart = await getHydratedCartById(cartId);
  if (!cart || cart.items.length === 0) {
    throw new Error("Add items to your cart before applying a discount code.");
  }

  const dRows = await db
    .select()
    .from(discounts)
    .where(sql`upper(${discounts.code}) = ${code}`)
    .limit(1);

  const discount = dRows[0];
  if (!discount) throw new Error("Invalid discount code.");

  const evalRes = evaluateDiscountEligibility(discount, cart.subtotalPaisas);
  if (!evalRes.valid) {
    throw new Error(evalRes.reason || "Discount code is not applicable.");
  }

  await db
    .update(carts)
    .set({ discountId: discount.id, updatedAt: new Date() })
    .where(eq(carts.id, cartId));

  return (await getHydratedCartById(cartId))!;
}

export async function removeDiscountFromCart(
  cartId: number
): Promise<HydratedCart> {
  await db
    .update(carts)
    .set({ discountId: null, updatedAt: new Date() })
    .where(eq(carts.id, cartId));
  return (await getHydratedCartById(cartId))!;
}
