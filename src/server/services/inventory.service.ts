import { asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/server/db";
import {
  inventoryMovements,
  products,
  productVariants,
  users,
} from "@/server/db/schema";
import { recordAuditLog } from "@/server/audit";

export async function listInventoryVariants(onlyLowStock = false) {
  const rows = await db
    .select({
      variantId: productVariants.id,
      sku: productVariants.sku,
      variantTitle: productVariants.title,
      pricePaisas: productVariants.pricePaisas,
      stockQuantity: productVariants.stockQuantity,
      reservedQuantity: productVariants.reservedQuantity,
      lowStockThreshold: productVariants.lowStockThreshold,
      isActive: productVariants.isActive,
      productId: products.id,
      productTitle: products.title,
      productSlug: products.slug,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(isNull(products.deletedAt))
    .orderBy(asc(productVariants.stockQuantity), asc(products.title));

  if (onlyLowStock) {
    return rows.filter((r) => r.stockQuantity <= r.lowStockThreshold);
  }
  return rows;
}

export async function adjustVariantStock(params: {
  actorUserId: number;
  variantId: number;
  delta: number;
  note: string;
}): Promise<{ newBalance: number }> {
  if (params.delta === 0) {
    throw new Error("Stock adjustment quantity must be non-zero.");
  }

  const newBalance = await db.transaction(async (tx) => {
    const locked = await tx
      .select()
      .from(productVariants)
      .where(eq(productVariants.id, params.variantId))
      .for("update")
      .limit(1);

    const variant = locked[0];
    if (!variant) throw new Error("Variant not found.");

    const updatedQty = variant.stockQuantity + params.delta;
    if (updatedQty < 0) {
      throw new Error(
        `Cannot reduce stock below 0 (current stock: ${variant.stockQuantity}).`
      );
    }

    await tx
      .update(productVariants)
      .set({ stockQuantity: updatedQty, updatedAt: new Date() })
      .where(eq(productVariants.id, variant.id));

    await tx.insert(inventoryMovements).values({
      variantId: variant.id,
      actorUserId: params.actorUserId,
      changeQuantity: params.delta,
      balanceAfter: updatedQty,
      reason: "manual_adjustment",
      note: params.note.trim() || "Manual inventory adjustment",
    });

    return updatedQty;
  });

  await recordAuditLog({
    actorUserId: params.actorUserId,
    action: "inventory.adjusted",
    entityType: "product_variant",
    entityId: params.variantId,
    metadata: { delta: params.delta, newBalance, note: params.note },
  });

  return { newBalance };
}

export async function listRecentInventoryMovements(limit = 50) {
  return db
    .select({
      id: inventoryMovements.id,
      variantId: inventoryMovements.variantId,
      sku: productVariants.sku,
      variantTitle: productVariants.title,
      productTitle: products.title,
      changeQuantity: inventoryMovements.changeQuantity,
      balanceAfter: inventoryMovements.balanceAfter,
      reason: inventoryMovements.reason,
      note: inventoryMovements.note,
      actorName: sql<string | null>`${users.fullName}`,
      createdAt: inventoryMovements.createdAt,
    })
    .from(inventoryMovements)
    .innerJoin(
      productVariants,
      eq(inventoryMovements.variantId, productVariants.id)
    )
    .innerJoin(products, eq(productVariants.productId, products.id))
    .leftJoin(users, eq(inventoryMovements.actorUserId, users.id))
    .orderBy(desc(inventoryMovements.createdAt))
    .limit(limit);
}
