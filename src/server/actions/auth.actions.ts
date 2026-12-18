"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  authenticateUser,
  createSession,
  destroySession,
  registerCustomer,
} from "@/server/auth/session";
import { isAdminRole } from "@/server/auth/rbac";
import { normalizePakistaniPhone } from "@/lib/pakistan";

export interface ActionState {
  error?: string;
  success?: string;
}

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().optional(),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export async function loginAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid credentials." };
  }

  const user = await authenticateUser(parsed.data.email, parsed.data.password);
  if (!user) {
    return { error: "Invalid email or password." };
  }

  await createSession(user.id);
  revalidatePath("/", "layout");

  const nextUrl = String(formData.get("next") || "/account");
  redirect(nextUrl.startsWith("/") ? nextUrl : "/account");
}

export async function adminLoginAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid credentials." };
  }

  const user = await authenticateUser(parsed.data.email, parsed.data.password);
  if (!user || !isAdminRole(user.role)) {
    return { error: "Invalid administrator credentials." };
  }

  await createSession(user.id);
  revalidatePath("/admin", "layout");
  redirect("/admin");
}

export async function registerAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid registration details." };
  }

  let phoneE164: string | null = null;
  if (parsed.data.phone) {
    phoneE164 = normalizePakistaniPhone(parsed.data.phone);
    if (!phoneE164) {
      return {
        error:
          "Enter a valid Pakistani mobile number (e.g. 0300-1234567 or +92 300 1234567).",
      };
    }
  }

  try {
    const user = await registerCustomer({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      password: parsed.data.password,
      phoneE164,
    });
    await createSession(user.id);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Unable to create account.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/account");
}

export async function logoutAction(redirectTo = "/") {
  await destroySession();
  revalidatePath("/", "layout");
  redirect(redirectTo);
}
