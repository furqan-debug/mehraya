import Link from "next/link";
import { Bell, Heart, PackageSearch, Search, ShieldCheck, User } from "lucide-react";
import type { BrandConfig } from "@/config/brand.config";
import type { HydratedCart } from "@/server/services/cart.service";
import type { SessionUser } from "@/server/auth/session";
import { isAdminRole } from "@/server/auth/rbac";
import { BrandLogo } from "@/components/shared/brand-logo";
import { CartSheet } from "./cart-sheet";

export function StorefrontHeader({
  brand,
  categories,
  cart,
  user,
  unreadNotifications,
}: {
  brand: BrandConfig;
  categories: Array<{ id: number; name: string; slug: string }>;
  cart: HydratedCart;
  user: SessionUser | null;
  unreadNotifications: number;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      {brand.announcementBar.enabled && brand.announcementBar.text && (
        <div className="border-b border-border bg-primary px-4 py-2 text-center text-xs text-primary-foreground">
          <Link href={brand.announcementBar.href || "/products"} className="hover:underline">
            {brand.announcementBar.text}
          </Link>
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <BrandLogo brand={brand} />
          <nav className="hidden lg:flex items-center gap-6 text-sm text-muted-foreground">
            <Link
              href="/products"
              className="font-medium text-foreground transition-colors hover:text-foreground"
            >
              Shop All
            </Link>
            {categories.slice(0, 4).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="transition-colors hover:text-foreground"
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <form
            action="/products"
            method="GET"
            className="hidden md:flex items-center relative"
          >
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="search"
              name="q"
              placeholder="Search products..."
              className="h-9 w-52 lg:w-64 rounded-md border border-border bg-surface-subtle pl-8 pr-3 text-xs placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </form>

          <Link
            href="/track"
            title="Track Order"
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <PackageSearch className="h-4 w-4" />
            <span className="hidden xl:inline">Track</span>
          </Link>

          {user && isAdminRole(user.role) && (
            <Link
              href="/admin"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 text-xs font-medium text-foreground hover:bg-muted"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          {user && (
            <>
              <Link
                href="/account/wishlist"
                aria-label="Wishlist"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Heart className="h-4 w-4" />
              </Link>
              <Link
                href="/account/notifications"
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />
                )}
              </Link>
            </>
          )}

          <Link
            href={user ? "/account" : "/login"}
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">
              {user ? user.fullName.split(" ")[0] : "Sign in"}
            </span>
          </Link>

          <CartSheet initialCart={cart} />
        </div>
      </div>
    </header>
  );
}
