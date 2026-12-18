import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, sql } from "drizzle-orm";
import { ulid } from "ulid";
import { db } from "@/server/db";
import { sessions, users, type UserRole } from "@/server/db/schema";
import { generateSecureToken, sha256Hex } from "@/server/security/crypto";
import { hashPassword, verifyPassword } from "./password";
import { hasPermission, isAdminRole, type AdminPermission } from "./rbac";

export const SESSION_COOKIE_NAME = "mh_session";
const SESSION_TTL_DAYS = 14;

export interface SessionUser {
  id: number;
  publicId: string;
  email: string;
  phoneE164: string | null;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

export async function createSession(userId: number): Promise<string> {
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  let ipAddress: string | null = null;
  let userAgent: string | null = null;
  try {
    const hdrs = await headers();
    ipAddress = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    userAgent = hdrs.get("user-agent");
  } catch {
    // Invoked outside request context (e.g. unit tests)
  }

  await db.insert(sessions).values({
    tokenHash,
    userId,
    expiresAt,
    ipAddress,
    userAgent,
  });

  await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, userId));

  try {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt,
    });
  } catch {
    // Invoked outside request context
  }

  return rawToken;
}

export async function destroySession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (rawToken) {
      await db
        .delete(sessions)
        .where(eq(sessions.tokenHash, sha256Hex(rawToken)));
    }
    cookieStore.delete(SESSION_COOKIE_NAME);
  } catch {
    // Ignore outside request context
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  let rawToken: string | undefined;
  try {
    const cookieStore = await cookies();
    rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  } catch {
    return null;
  }

  if (!rawToken) return null;
  const tokenHash = sha256Hex(rawToken);

  const rows = await db
    .select({
      id: users.id,
      publicId: users.publicId,
      email: users.email,
      phoneE164: users.phoneE164,
      fullName: users.fullName,
      role: users.role,
      isActive: users.isActive,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        gt(sessions.expiresAt, new Date()),
        eq(users.isActive, true)
      )
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function requireUser(redirectPath = "/login"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(redirectPath);
  }
  return user;
}

export async function requireAdminUser(
  permission?: AdminPermission
): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) {
    redirect("/admin/login");
  }
  if (permission && !hasPermission(user.role, permission)) {
    redirect("/admin?error=forbidden");
  }
  return user;
}

export async function assertAdminPermission(
  permission: AdminPermission
): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) {
    throw new Error("Authentication required");
  }
  if (!hasPermission(user.role, permission)) {
    throw new Error("Insufficient administrative permissions");
  }
  return user;
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<SessionUser | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const rows = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = ${normalizedEmail}`)
    .limit(1);

  const user = rows[0];
  if (!user || !user.isActive) return null;

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;

  return {
    id: user.id,
    publicId: user.publicId,
    email: user.email,
    phoneE164: user.phoneE164,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
  };
}

export async function registerCustomer(input: {
  email: string;
  password: string;
  fullName: string;
  phoneE164?: string | null;
}): Promise<SessionUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(${users.email}) = ${normalizedEmail}`)
    .limit(1);

  if (existing.length > 0) {
    throw new Error("An account with this email already exists.");
  }

  const passwordHash = await hashPassword(input.password);
  const [created] = await db
    .insert(users)
    .values({
      publicId: ulid(),
      email: normalizedEmail,
      passwordHash,
      fullName: input.fullName.trim(),
      phoneE164: input.phoneE164 ?? null,
      role: "customer",
      isActive: true,
    })
    .returning({
      id: users.id,
      publicId: users.publicId,
      email: users.email,
      phoneE164: users.phoneE164,
      fullName: users.fullName,
      role: users.role,
      isActive: users.isActive,
    });

  return created;
}
