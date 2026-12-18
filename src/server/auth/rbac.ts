import type { UserRole } from "@/server/db/schema";

export type AdminPermission =
  | "dashboard:view"
  | "products:manage"
  | "categories:manage"
  | "inventory:manage"
  | "orders:view"
  | "orders:manage"
  | "payments:verify"
  | "payments:configure"
  | "customers:view"
  | "customers:manage"
  | "discounts:manage"
  | "shipping:configure"
  | "notifications:configure"
  | "settings:manage"
  | "staff:manage";

export const ADMIN_ROLES: readonly UserRole[] = [
  "support_staff",
  "operations_manager",
  "store_admin",
  "super_admin",
];

const ROLE_PERMISSIONS: Record<UserRole, readonly AdminPermission[]> = {
  customer: [],
  support_staff: ["dashboard:view", "orders:view", "customers:view"],
  operations_manager: [
    "dashboard:view",
    "products:manage",
    "categories:manage",
    "inventory:manage",
    "orders:view",
    "orders:manage",
    "payments:verify",
    "customers:view",
  ],
  store_admin: [
    "dashboard:view",
    "products:manage",
    "categories:manage",
    "inventory:manage",
    "orders:view",
    "orders:manage",
    "payments:verify",
    "payments:configure",
    "customers:view",
    "customers:manage",
    "discounts:manage",
    "shipping:configure",
    "notifications:configure",
    "settings:manage",
  ],
  super_admin: [
    "dashboard:view",
    "products:manage",
    "categories:manage",
    "inventory:manage",
    "orders:view",
    "orders:manage",
    "payments:verify",
    "payments:configure",
    "customers:view",
    "customers:manage",
    "discounts:manage",
    "shipping:configure",
    "notifications:configure",
    "settings:manage",
    "staff:manage",
  ],
};

export function isAdminRole(role: UserRole): boolean {
  return ADMIN_ROLES.includes(role);
}

export function hasPermission(
  role: UserRole,
  permission: AdminPermission
): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: "Customer",
  support_staff: "Support Staff",
  operations_manager: "Operations Manager",
  store_admin: "Store Admin",
  super_admin: "Super Admin",
};
