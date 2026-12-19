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
  Menu,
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
      label: "Catalogue",
      items: [
        {
          href: "/admin/products",
          label: "Products",
          icon: Package,
          show: hasPermission(user.role, "products:manage"),
        },
        {
          href: "/admin/categories",
          label: "Collections",
          icon: FolderTree,
          show: hasPermission(user.role, "categories:manage"),
        },
        {
          href: "/admin/inventory",
          label: "Inventory Ledger",
          icon: Boxes,
          show: hasPermission(user.role, "inventory:manage"),
        },
        {
          href: "/admin/discounts",
          label: "Privileges & Coupons",
          icon: Tag,
          show: hasPermission(user.role, "discounts:manage"),
        },
      ],
    },
    {
      label: "Clients & Maison Config",
      items: [
        {
          href: "/admin/customers",
          label: "Clients",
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
          label: "Maison & Roles",
          icon: Settings,
          show: hasPermission(user.role, "settings:manage"),
        },
      ],
    },
  ];

  const allVisibleLinks = navGroups.flatMap((g) =>
    g.items.filter((i) => i.show)
  );

  return (
    <div className="flex min-h-screen bg-admin-canvas text-[#13100c]">
      {/* Deep Espresso (#13100c) Executive Sidebar */}
      <aside className="hidden w-[256px] shrink-0 flex-col border-r border-[#3e3327] bg-[#13100c] text-[#e7e2db] lg:flex">
        <div className="flex h-[74px] flex-col items-start justify-center border-b border-[#3e3327] px-6">
          <BrandLogo
            brand={brand}
            href="/admin"
            className="items-start text-[#e7e2db]"
            wordmarkClassName="h-6"
          />
          <span className="mt-1 text-[9px] uppercase tracking-[0.28em] text-[#aba093]">
            Admin Console
          </span>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3.5 py-6">
          {navGroups.map((group) => {
            const visible = group.items.filter((i) => i.show);
            if (visible.length === 0) return null;
            return (
              <div key={group.label}>
                <p className="px-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#aba093]">
                  {group.label}
                </p>
                <div className="mt-2 space-y-0.5">
                  {visible.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-2.5 rounded-[2px] px-3 py-2 text-xs text-[#e7e2db]/80 transition-colors hover:bg-[#3e3327] hover:text-[#e7e2db]"
                    >
                      <item.icon className="h-4 w-4 shrink-0 stroke-[1.5] text-[#aba093]" />
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-[#3e3327] p-5 text-xs">
          <p className="font-medium text-[#e7e2db] truncate">{user.fullName}</p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#aba093]">
            {ROLE_LABELS[user.role]}
          </p>
          <div className="mt-4 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[11px] text-[#aba093] hover:text-[#e7e2db]"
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
                className="inline-flex items-center gap-1 text-[11px] text-[#aba093] hover:text-[#e7e2db] cursor-pointer"
              >
                <LogOut className="h-3 w-3" /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Responsive Mobile Admin Topbar & Full Menu Disclosure */}
        <header className="border-b border-[#3e3327] bg-[#13100c] text-[#e7e2db] lg:hidden">
          <div className="flex h-14 items-center justify-between px-5">
            <BrandLogo
              brand={brand}
              href="/admin"
              className="text-[#e7e2db]"
              wordmarkClassName="h-5"
            />
            <div className="flex items-center gap-4 text-xs">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#aba093]"
              >
                Store <ExternalLink className="h-3 w-3" />
              </Link>
              <details className="relative">
                <summary className="list-none cursor-pointer p-1">
                  <Menu className="h-5 w-5" />
                </summary>
                <div className="absolute right-0 top-10 z-50 w-60 border border-[#3e3327] bg-[#13100c] p-3 shadow-2xl space-y-1">
                  {allVisibleLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#e7e2db]/85 hover:bg-[#3e3327]"
                    >
                      <item.icon className="h-3.5 w-3.5 text-[#aba093]" />
                      {item.label}
                    </Link>
                  ))}
                </div>
              </details>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-9 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
