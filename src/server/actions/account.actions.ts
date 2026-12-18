"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import {
  customerAddresses,
  customerNotifications,
  users,
} from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { normalizePakistaniPhone } from "@/lib/pakistan";

export async function saveAddressAction(formData: FormData) {
  const user = await requireUser();
  const idRaw = formData.get("id");
  const id = idRaw ? Number(idRaw) : undefined;
  const label = String(formData.get("label") || "Home").trim();
  const recipientName = String(formData.get("recipientName") || "").trim();
  const phoneRaw = String(formData.get("phone") || "").trim();
  const province = String(formData.get("province") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const area = String(formData.get("area") || "").trim();
  const streetAddress = String(formData.get("streetAddress") || "").trim();
  const landmark = String(formData.get("landmark") || "").trim() || null;
  const postalCode = String(formData.get("postalCode") || "").trim() || null;
  const isDefault = formData.get("isDefault") === "on";

  const phoneE164 = normalizePakistaniPhone(phoneRaw);
  if (!phoneE164) {
    return { ok: false as const, error: "Enter a valid Pakistani mobile number." };
  }
  if (!recipientName || !province || !city || !area || !streetAddress) {
    return { ok: false as const, error: "Complete all required address fields." };
  }

  if (isDefault) {
    await db
      .update(customerAddresses)
      .set({ isDefault: false })
      .where(eq(customerAddresses.userId, user.id));
  }

  if (id) {
    await db
      .update(customerAddresses)
      .set({
        label,
        recipientName,
        phoneE164,
        province,
        city,
        area,
        streetAddress,
        landmark,
        postalCode,
        isDefault,
        updatedAt: new Date(),
      })
      .where(
        and(eq(customerAddresses.id, id), eq(customerAddresses.userId, user.id))
      );
  } else {
    await db.insert(customerAddresses).values({
      userId: user.id,
      label,
      recipientName,
      phoneE164,
      province,
      city,
      area,
      streetAddress,
      landmark,
      postalCode,
      isDefault,
    });
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { ok: true as const };
}

export async function deleteAddressAction(addressId: number) {
  const user = await requireUser();
  await db
    .delete(customerAddresses)
    .where(
      and(
        eq(customerAddresses.id, addressId),
        eq(customerAddresses.userId, user.id)
      )
    );
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
}

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  const fullName = String(formData.get("fullName") || "").trim();
  const phoneRaw = String(formData.get("phone") || "").trim();
  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");

  if (fullName.length < 2) {
    return { ok: false as const, error: "Full name is required." };
  }

  let phoneE164: string | null = null;
  if (phoneRaw) {
    phoneE164 = normalizePakistaniPhone(phoneRaw);
    if (!phoneE164) {
      return { ok: false as const, error: "Invalid Pakistani mobile number." };
    }
  }

  const updates: Partial<typeof users.$inferInsert> = {
    fullName,
    phoneE164,
    updatedAt: new Date(),
  };

  if (newPassword) {
    if (newPassword.length < 8) {
      return {
        ok: false as const,
        error: "New password must be at least 8 characters.",
      };
    }
    const [dbUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);
    const valid = await verifyPassword(currentPassword, dbUser.passwordHash);
    if (!valid) {
      return { ok: false as const, error: "Current password is incorrect." };
    }
    updates.passwordHash = await hashPassword(newPassword);
  }

  await db.update(users).set(updates).where(eq(users.id, user.id));
  revalidatePath("/account");
  revalidatePath("/account/profile");
  return { ok: true as const };
}

export async function markNotificationsReadAction() {
  const user = await requireUser();
  await db
    .update(customerNotifications)
    .set({ isRead: true })
    .where(eq(customerNotifications.userId, user.id));
  revalidatePath("/account/notifications");
  revalidatePath("/", "layout");
}
