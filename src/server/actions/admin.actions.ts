"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { ulid } from "ulid";
import { db } from "@/server/db";
import {
  bankAccounts,
  discounts,
  shippingRates,
  shippingZones,
  users,
  type CourierCode,
  type DiscountType,
  type OrderStatus,
  type UserRole,
} from "@/server/db/schema";
import { assertAdminPermission } from "@/server/auth/session";
import { hashPassword } from "@/server/auth/password";
import { recordAuditLog } from "@/server/audit";
import {
  adminDeleteCategory,
  adminSoftDeleteProduct,
  adminUpsertCategory,
  adminUpsertProduct,
  type UpsertProductInput,
} from "@/server/services/catalog.service";
import { adjustVariantStock } from "@/server/services/inventory.service";
import {
  adminCancelOrder,
  adminCreateShipment,
  adminRecordRefund,
  adminReviewPaymentProof,
  adminUpdateOrderStatus,
} from "@/server/services/order-admin.service";
import {
  saveIntegrationConfig,
  setSetting,
  type ProviderType,
} from "@/server/integrations/config.service";
import { pkrToPaisas } from "@/lib/pakistan";

// ---------------------------------------------------------------------------
// Catalog & Categories
// ---------------------------------------------------------------------------

export async function adminSaveProductAction(input: UpsertProductInput) {
  try {
    const admin = await assertAdminPermission("products:manage");
    const id = await adminUpsertProduct(admin.id, input);
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true as const, id };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not save product.",
    };
  }
}

export async function adminDeleteProductAction(productId: number) {
  const admin = await assertAdminPermission("products:manage");
  await adminSoftDeleteProduct(admin.id, productId);
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
}

export async function adminSaveCategoryAction(formData: FormData) {
  try {
    const admin = await assertAdminPermission("categories:manage");
    const idRaw = formData.get("id");
    await adminUpsertCategory(admin.id, {
      id: idRaw ? Number(idRaw) : undefined,
      name: String(formData.get("name") || ""),
      slug: String(formData.get("slug") || ""),
      description: String(formData.get("description") || "") || null,
      imageUrl: String(formData.get("imageUrl") || "") || null,
      parentId: formData.get("parentId") ? Number(formData.get("parentId")) : null,
      isFeatured: formData.get("isFeatured") === "on",
      isActive: formData.get("isActive") !== "off",
      sortOrder: Number(formData.get("sortOrder") || 0),
    });
    revalidatePath("/admin/categories");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not save category.",
    };
  }
}

export async function adminDeleteCategoryAction(categoryId: number) {
  const admin = await assertAdminPermission("categories:manage");
  await adminDeleteCategory(admin.id, categoryId);
  revalidatePath("/admin/categories");
  revalidatePath("/");
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export async function adminAdjustStockAction(input: {
  variantId: number;
  delta: number;
  note: string;
}) {
  try {
    const admin = await assertAdminPermission("inventory:manage");
    const res = await adjustVariantStock({
      actorUserId: admin.id,
      variantId: input.variantId,
      delta: input.delta,
      note: input.note,
    });
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/products");
    revalidatePath("/products");
    return { ok: true as const, newBalance: res.newBalance };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Stock adjustment failed.",
    };
  }
}

// ---------------------------------------------------------------------------
// Orders, Bank Transfer Verification, Shipments & Refunds
// ---------------------------------------------------------------------------

export async function adminUpdateOrderStatusAction(input: {
  orderId: number;
  nextStatus: OrderStatus;
  note?: string;
}) {
  try {
    const admin = await assertAdminPermission("orders:manage");
    await adminUpdateOrderStatus({
      actorUserId: admin.id,
      orderId: input.orderId,
      nextStatus: input.nextStatus,
      note: input.note,
    });
    revalidatePath(`/admin/orders/${input.orderId}`);
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Status update failed.",
    };
  }
}

export async function adminReviewProofAction(input: {
  proofId: number;
  decision: "verified" | "rejected";
  reviewNote?: string;
}) {
  try {
    const admin = await assertAdminPermission("payments:verify");
    await adminReviewPaymentProof({
      actorUserId: admin.id,
      proofId: input.proofId,
      decision: input.decision,
      reviewNote: input.reviewNote,
    });
    revalidatePath("/admin/payments/verifications");
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Review failed.",
    };
  }
}

export async function adminCreateShipmentAction(input: {
  orderId: number;
  courierCode: CourierCode;
  manualCourierName?: string;
  manualTrackingNumber?: string;
  manualTrackingUrl?: string;
}) {
  try {
    const admin = await assertAdminPermission("orders:manage");
    await adminCreateShipment({
      actorUserId: admin.id,
      ...input,
    });
    revalidatePath(`/admin/orders/${input.orderId}`);
    revalidatePath("/admin/orders");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Failed to dispatch shipment.",
    };
  }
}

export async function adminCancelOrderAction(orderId: number, reason: string) {
  try {
    const admin = await assertAdminPermission("orders:manage");
    await adminCancelOrder({ actorUserId: admin.id, orderId, reason });
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath("/admin/orders");
    revalidatePath("/admin/inventory");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Cancellation failed.",
    };
  }
}

export async function adminRefundOrderAction(input: {
  orderId: number;
  amountPkr: number;
  reason: string;
  method: string;
  reference?: string;
}) {
  try {
    const admin = await assertAdminPermission("orders:manage");
    await adminRecordRefund({
      actorUserId: admin.id,
      orderId: input.orderId,
      amountPaisas: pkrToPaisas(input.amountPkr),
      reason: input.reason,
      method: input.method,
      reference: input.reference,
    });
    revalidatePath(`/admin/orders/${input.orderId}`);
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Refund failed.",
    };
  }
}

// ---------------------------------------------------------------------------
// Discounts & Coupons
// ---------------------------------------------------------------------------

export async function adminCreateDiscountAction(formData: FormData) {
  try {
    const admin = await assertAdminPermission("discounts:manage");
    const code = String(formData.get("code") || "")
      .trim()
      .toUpperCase();
    const description = String(formData.get("description") || "").trim() || null;
    const type = String(formData.get("type") || "percentage") as DiscountType;
    const rawValue = Number(formData.get("value") || 0);
    const value = type === "fixed_amount" ? pkrToPaisas(rawValue) : Math.round(rawValue);
    const minOrderPkr = Number(formData.get("minOrderPkr") || 0);
    const maxDiscountPkrRaw = String(formData.get("maxDiscountPkr") || "").trim();
    const usageLimitRaw = String(formData.get("usageLimit") || "").trim();
    const expiresAtRaw = String(formData.get("expiresAt") || "").trim();

    if (!code) return { ok: false as const, error: "Discount code is required." };

    const [created] = await db
      .insert(discounts)
      .values({
        code,
        description,
        type,
        value,
        minOrderPaisas: pkrToPaisas(minOrderPkr),
        maxDiscountPaisas: maxDiscountPkrRaw
          ? pkrToPaisas(Number(maxDiscountPkrRaw))
          : null,
        usageLimit: usageLimitRaw ? Number(usageLimitRaw) : null,
        expiresAt: expiresAtRaw ? new Date(expiresAtRaw) : null,
        isActive: true,
      })
      .returning({ id: discounts.id });

    await recordAuditLog({
      actorUserId: admin.id,
      action: "discount.created",
      entityType: "discount",
      entityId: created.id,
      metadata: { code, type },
    });

    revalidatePath("/admin/discounts");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Could not create discount.",
    };
  }
}

export async function adminToggleDiscountAction(
  discountId: number,
  isActive: boolean
) {
  const admin = await assertAdminPermission("discounts:manage");
  await db
    .update(discounts)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(discounts.id, discountId));
  await recordAuditLog({
    actorUserId: admin.id,
    action: isActive ? "discount.enabled" : "discount.disabled",
    entityType: "discount",
    entityId: discountId,
  });
  revalidatePath("/admin/discounts");
}

// ---------------------------------------------------------------------------
// Shipping Zones, Bank Accounts & Encrypted Integration Configs
// ---------------------------------------------------------------------------

export async function adminCreateShippingZoneAction(formData: FormData) {
  try {
    const admin = await assertAdminPermission("shipping:configure");
    const name = String(formData.get("name") || "").trim();
    const cities = String(formData.get("cities") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const provinces = String(formData.get("provinces") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const rateName = String(formData.get("rateName") || "Standard Courier").trim();
    const baseRatePkr = Number(formData.get("baseRatePkr") || 250);
    const freeThresholdRaw = String(formData.get("freeThresholdPkr") || "").trim();
    const perKgPkr = Number(formData.get("perKgPkr") || 100);
    const estimatedDaysMin = Number(formData.get("estimatedDaysMin") || 2);
    const estimatedDaysMax = Number(formData.get("estimatedDaysMax") || 4);
    const priority = Number(formData.get("priority") || 5);

    if (!name) return { ok: false as const, error: "Zone name is required." };

    const [zone] = await db
      .insert(shippingZones)
      .values({ name, cities, provinces, priority, isActive: true })
      .returning({ id: shippingZones.id });

    await db.insert(shippingRates).values({
      zoneId: zone.id,
      name: rateName,
      baseRatePaisas: pkrToPaisas(baseRatePkr),
      freeShippingThresholdPaisas: freeThresholdRaw
        ? pkrToPaisas(Number(freeThresholdRaw))
        : null,
      baseWeightGrams: 1000,
      perKgSurchargePaisas: pkrToPaisas(perKgPkr),
      estimatedDaysMin,
      estimatedDaysMax,
      isActive: true,
    });

    await recordAuditLog({
      actorUserId: admin.id,
      action: "shipping_zone.created",
      entityType: "shipping_zone",
      entityId: zone.id,
      metadata: { name },
    });

    revalidatePath("/admin/shipping");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not add shipping zone.",
    };
  }
}

export async function adminDeleteShippingZoneAction(zoneId: number) {
  const admin = await assertAdminPermission("shipping:configure");
  await db.delete(shippingZones).where(eq(shippingZones.id, zoneId));
  await recordAuditLog({
    actorUserId: admin.id,
    action: "shipping_zone.deleted",
    entityType: "shipping_zone",
    entityId: zoneId,
  });
  revalidatePath("/admin/shipping");
}

export async function adminSaveCodPolicyAction(formData: FormData) {
  const admin = await assertAdminPermission("payments:configure");
  const enabled = formData.get("enabled") === "on";
  const feePkr = Number(formData.get("feePkr") || 0);
  const maxOrderRaw = String(formData.get("maxOrderPkr") || "").trim();
  const requirePhoneConfirmation = formData.get("requirePhoneConfirmation") === "on";

  await setSetting("cod_policy", {
    enabled,
    feePaisas: pkrToPaisas(feePkr),
    maxOrderPaisas: maxOrderRaw ? pkrToPaisas(Number(maxOrderRaw)) : null,
    requirePhoneConfirmation,
  });

  await recordAuditLog({
    actorUserId: admin.id,
    action: "payments.cod_policy_updated",
    entityType: "store_settings",
    entityId: "cod_policy",
  });
  revalidatePath("/admin/payments");
  revalidatePath("/checkout");
}

export async function adminAddBankAccountAction(formData: FormData) {
  const admin = await assertAdminPermission("payments:configure");
  await db.insert(bankAccounts).values({
    bankName: String(formData.get("bankName") || "").trim(),
    accountTitle: String(formData.get("accountTitle") || "").trim(),
    accountNumber: String(formData.get("accountNumber") || "").trim(),
    iban: String(formData.get("iban") || "").trim().toUpperCase(),
    raastId: String(formData.get("raastId") || "").trim() || null,
    instructions: String(formData.get("instructions") || "").trim() || null,
    isActive: true,
  });
  await recordAuditLog({
    actorUserId: admin.id,
    action: "bank_account.added",
    entityType: "bank_account",
    entityId: "new",
  });
  revalidatePath("/admin/payments");
}

export async function adminDeleteBankAccountAction(id: number) {
  const admin = await assertAdminPermission("payments:configure");
  await db.delete(bankAccounts).where(eq(bankAccounts.id, id));
  await recordAuditLog({
    actorUserId: admin.id,
    action: "bank_account.deleted",
    entityType: "bank_account",
    entityId: id,
  });
  revalidatePath("/admin/payments");
}

export async function adminSaveIntegrationConfigAction(input: {
  providerType: ProviderType;
  providerKey: string;
  isEnabled: boolean;
  publicConfig: Record<string, string>;
  newSecrets: Record<string, string>;
}) {
  const perm =
    input.providerType === "payment"
      ? "payments:configure"
      : input.providerType === "courier"
        ? "shipping:configure"
        : "notifications:configure";

  const admin = await assertAdminPermission(perm);
  await saveIntegrationConfig(input);
  await recordAuditLog({
    actorUserId: admin.id,
    action: "integration.updated",
    entityType: input.providerType,
    entityId: input.providerKey,
    metadata: { isEnabled: input.isEnabled },
  });

  revalidatePath("/admin/payments");
  revalidatePath("/admin/shipping");
  revalidatePath("/admin/notifications");
}

// ---------------------------------------------------------------------------
// Store Settings & Staff RBAC
// ---------------------------------------------------------------------------

export async function adminSaveStoreSettingsAction(formData: FormData) {
  const admin = await assertAdminPermission("settings:manage");
  await setSetting("brand_profile", {
    name: String(formData.get("name") || "STOREFRONT").trim(),
    legalName: String(formData.get("legalName") || "").trim(),
    tagline: String(formData.get("tagline") || "").trim(),
    supportEmail: String(formData.get("supportEmail") || "").trim(),
    supportPhone: String(formData.get("supportPhone") || "").trim(),
    whatsappNumber: String(formData.get("whatsappNumber") || "").trim(),
    address: String(formData.get("address") || "").trim(),
    logoUrl: String(formData.get("logoUrl") || "").trim() || null,
    announcementBar: {
      enabled: formData.get("announcementEnabled") === "on",
      text: String(formData.get("announcementText") || "").trim(),
      href: String(formData.get("announcementHref") || "/products").trim(),
    },
  });

  await recordAuditLog({
    actorUserId: admin.id,
    action: "settings.brand_updated",
    entityType: "store_settings",
    entityId: "brand_profile",
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
}

export async function adminCreateStaffAction(formData: FormData) {
  try {
    const admin = await assertAdminPermission("staff:manage");
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const fullName = String(formData.get("fullName") || "").trim();
    const password = String(formData.get("password") || "");
    const role = String(formData.get("role") || "support_staff") as UserRole;

    if (!email || !fullName || password.length < 8) {
      return {
        ok: false as const,
        error: "Name, email, and an 8+ character password are required.",
      };
    }

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${email}`)
      .limit(1);
    if (existing.length > 0) {
      return { ok: false as const, error: "A user with this email already exists." };
    }

    const [created] = await db
      .insert(users)
      .values({
        publicId: ulid(),
        email,
        fullName,
        passwordHash: await hashPassword(password),
        role,
        isActive: true,
      })
      .returning({ id: users.id });

    await recordAuditLog({
      actorUserId: admin.id,
      action: "staff.created",
      entityType: "user",
      entityId: created.id,
      metadata: { email, role },
    });

    revalidatePath("/admin/settings");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not create staff user.",
    };
  }
}

export async function adminUpdateUserRoleStatusAction(
  userId: number,
  role: UserRole,
  isActive: boolean
) {
  const admin = await assertAdminPermission("staff:manage");
  await db
    .update(users)
    .set({ role, isActive, updatedAt: new Date() })
    .where(eq(users.id, userId));
  await recordAuditLog({
    actorUserId: admin.id,
    action: "user.role_updated",
    entityType: "user",
    entityId: userId,
    metadata: { role, isActive },
  });
  revalidatePath("/admin/settings");
  revalidatePath("/admin/customers");
}
