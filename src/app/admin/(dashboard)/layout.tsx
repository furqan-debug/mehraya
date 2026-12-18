import Link from "next/link";
import {
  Bell,
  Boxes,
  CreditCard,
  ExternalLink,
  FolderTree,
  Landmark,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  Truck,
  Users,
} from "lucide-react";
import { requireAdminUser } from "@/server/auth/session";
import { hasPermission, ROLE_LABELS } from "@/server/auth/rbac";
import { getBrandSettings } from "@/server/integrations/config.service";
import { logoutAction } from "@/server/actions/auth.actions";
import { BrandLogo } from "@/components/shared/brand-logo";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdminUser("dashboard:view");
  const brand = await getBrandSettings();

  const navGroups = [
    {
      label: "Operations",
      items: [
        { href: "/admin", label: "Overview", icon: LayoutDashboard, show: true },
        {
          href: "/admin/orders",
          label: "Orders",
          icon: ShoppingCart,
          show: hasPermission(user.role, "orders:view"),
        },
        {
          href: "/admin/payments/verifications",
          label: "Bank Verifications",
          icon: Landmark,
          show: hasPermission(user.role, "payments:verify"),
        },
      ],
    },
    {
      label: "Catalog",
      items: [
        {
          href: "/admin/products",
          label: "Products",
          icon: Package,
          show: hasPermission(user.role, "products:manage"),
        },
        {
          href: "/admin/categories",
          label: "Categories",
          icon: FolderTree,
          show: hasPermission(user.role, "categories:manage"),
        },
        {
          href: "/admin/inventory",
          label: "Inventory",
          icon: Boxes,
          show: hasPermission(user.role, "inventory:manage"),
        },
        {
          href: "/admin/discounts",
          label: "Discounts",
          icon: Tag,
          show: hasPermission(user.role, "discounts:manage"),
        },
      ],
    },
    {
      label: "Customers & Config",
      items: [
        {
          href: "/admin/customers",
          label: "Customers",
          icon: Users,
          show: hasPermission(user.role, "customers:view"),
        },
        {
          href: "/admin/shipping",
          label: "Shipping & Couriers",
          icon: Truck,
          show: hasPermission(user.role, "shipping:configure"),
        },
        {
          href: "/admin/payments",
          label: "Payments & Banks",
          icon: CreditCard,
          show: hasPermission(user.role, "payments:configure"),
        },
        {
          href: "/admin/notifications",
          label: "WhatsApp / SMS",
          icon: Bell,
          show: hasPermission(user.role, "notifications:configure"),
        },
        {
          href: "/admin/settings",
          label: "Store & Roles",
          icon: Settings,
          show: hasPermission(user.role, "settings:manage"),
        },
      ],
    },
  ];

  return (
    <div className="flex min-h-screen bg-surface-subtle">
      {/* Sidebar */}
      <aside className="hidden w-[248px] shrink-0 flex-col border-r border-border bg-background lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <BrandLogo brand={brand} href="/admin" />
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {navGroups.map((group) => {
            const visible = group.items.filter((i) => i.show);
            if (visible.length === 0) return null;
            return (
              <div key={group.label}>
                <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </p>
                <div className="mt-1.5 space-y-0.5">
                  {visible.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-border p-4 text-xs">
          <p className="font-medium text-foreground truncate">{user.fullName}</p>
          <p className="text-[11px] text-muted-foreground">
            {ROLE_LABELS[user.role]}
          </p>
          <div className="mt-3 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
            >
              Storefront <ExternalLink className="h-3 w-3" />
            </Link>
            <form
              action={async () => {
                "use server";
                await logoutAction("/admin/login");
              }}
            >
              <button
                type="submit"
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive cursor-pointer"
              >
                <LogOut className="h-3 w-3" /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-14 items-center justify-between border-b border-border bg-background px-6 lg:hidden">
          <BrandLogo brand={brand} href="/admin" />
          <div className="flex items-center gap-3 text-xs">
            <Link href="/admin/orders" className="hover:underline">
              Orders
            </Link>
            <Link href="/admin/products" className="hover:underline">
              Products
            </Link>
            <Link href="/" className="text-muted-foreground hover:underline">
              Store
            </Link>
          </div>
        </header>
        <main className="flex-1 p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
