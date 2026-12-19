"use client";

import * as React from "react";
import Link from "next/link";
import * as Popover from "@radix-ui/react-popover";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Heart,
  ShieldCheck,
  User,
} from "lucide-react";
import type { BrandConfig } from "@/config/brand.config";
import type { HydratedCart } from "@/server/services/cart.service";
import type { SessionUser } from "@/server/auth/session";
import { isAdminRole } from "@/server/auth/rbac";
import { BrandLogo } from "@/components/shared/brand-logo";
import { MobileNavSheet } from "./mobile-nav-sheet";
import { SearchDialog } from "./search-dialog";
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
  const [collectionsOpen, setCollectionsOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#c5bcb0]/80 bg-[#e7e2db]/95 backdrop-blur-md">
      {/* Slide 12 3-Column Deep Espresso Utility Strip */}
      {brand.announcementBar.enabled && (
        <div className="bg-[#13100c] text-[#e7e2db]">
          <div className="mx-auto flex h-9 max-w-[1380px] items-center justify-center px-4 text-[10px] tracking-[0.14em] uppercase sm:px-6 md:justify-between lg:px-10">
            <span className="hidden md:inline text-[#e7e2db]/85">
              {brand.announcementBar.leftText ||
                "Free Shipping on Orders Over PKR 7,000"}
            </span>
            <Link
              href={brand.announcementBar.href || "/products"}
              className="font-medium tracking-[0.2em] text-[#e7e2db] hover:opacity-80"
            >
              {brand.announcementBar.text}
            </Link>
            <span className="hidden md:inline text-[#e7e2db]/85">
              {brand.announcementBar.rightText || "Easy Returns | 7 Days Return"}
            </span>
          </div>
        </div>
      )}

      {/* Slide 12 Symmetrical 3-Zone Luxury Navigation Bar */}
      <div className="mx-auto grid h-[74px] max-w-[1380px] grid-cols-3 items-center px-4 sm:px-6 lg:px-10">
        {/* Left Zone: Editorial Nav Links (Desktop) / Menu Trigger (Mobile) */}
        <div className="flex items-center gap-1 lg:gap-7">
          <MobileNavSheet
            brand={brand}
            categories={categories}
            isSignedIn={Boolean(user)}
          />

          <nav className="hidden lg:flex items-center gap-7 text-[12px] font-normal tracking-[0.08em] text-[#3e3327]">
            <Link
              href="/"
              className="transition-colors hover:text-[#13100c]"
            >
              Home
            </Link>
            <Link
              href="/products"
              className="transition-colors hover:text-[#13100c]"
            >
              Shop
            </Link>

            <Popover.Root
              open={collectionsOpen}
              onOpenChange={setCollectionsOpen}
            >
              <Popover.Trigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#13100c] focus:outline-none cursor-pointer"
                >
                  Collections
                  <ChevronDown className="h-3.5 w-3.5 stroke-[1.5] text-[#6c6052]" />
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="start"
                  sideOffset={20}
                  className="z-50 w-64 border border-[#aba093] bg-[#f2efe9] p-5 shadow-xl focus:outline-none"
                >
                  <p className="luxury-eyebrow text-[#6c6052] mb-3">
                    Curated Departments
                  </p>
                  <ul className="space-y-2.5 text-xs">
                    {categories.map((cat) => (
                      <li key={cat.id}>
                        <Link
                          href={`/categories/${cat.slug}`}
                          onClick={() => setCollectionsOpen(false)}
                          className="flex items-center justify-between py-0.5 text-[#3e3327] transition-colors hover:text-[#13100c]"
                        >
                          <span>{cat.name}</span>
                          <ArrowRight className="h-3 w-3 text-[#aba093]" />
                        </Link>
                      </li>
                    ))}
                    <li className="border-t border-[#c5bcb0] pt-2.5">
                      <Link
                        href="/products"
                        onClick={() => setCollectionsOpen(false)}
                        className="font-medium uppercase tracking-[0.14em] text-[10px] text-[#13100c] hover:underline"
                      >
                        View Entire Catalogue →
                      </Link>
                    </li>
                  </ul>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>

            <Link
              href="/about"
              className="transition-colors hover:text-[#13100c]"
            >
              About
            </Link>
            <Link
              href="/track"
              className="transition-colors hover:text-[#13100c]"
            >
              Track
            </Link>
          </nav>
        </div>

        {/* Center Zone: Signature MEHRAYA Editorial Wordmark */}
        <div className="flex items-center justify-center">
          <BrandLogo
            brand={brand}
            className="text-[#13100c]"
            wordmarkClassName="h-6 sm:h-7 md:h-[30px]"
          />
        </div>

        {/* Right Zone: Minimalist Luxury Icon Actions */}
        <div className="flex items-center justify-end gap-1 sm:gap-2.5">
          {user && isAdminRole(user.role) && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex h-8 items-center gap-1.5 border border-[#aba093] bg-[#f2efe9] px-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#13100c] transition-colors hover:bg-[#13100c] hover:text-[#e7e2db]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}

          <SearchDialog />

          <Link
            href={user ? "/account" : "/login"}
            aria-label={user ? "My Account" : "Sign in"}
            title={user ? user.fullName : "Sign in"}
            className="inline-flex h-9 w-9 items-center justify-center text-[#13100c] transition-opacity hover:opacity-65"
          >
            <User className="h-[18px] w-[18px] stroke-[1.5]" />
          </Link>

          <Link
            href={user ? "/account/wishlist" : "/login"}
            aria-label="Wishlist"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center text-[#13100c] transition-opacity hover:opacity-65"
          >
            <Heart className="h-[18px] w-[18px] stroke-[1.5]" />
          </Link>

          {user && (
            <Link
              href="/account/notifications"
              aria-label="Notifications"
              className="relative hidden sm:inline-flex h-9 w-9 items-center justify-center text-[#13100c] transition-opacity hover:opacity-65"
            >
              <Bell className="h-[18px] w-[18px] stroke-[1.5]" />
              {unreadNotifications > 0 && (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-destructive" />
              )}
            </Link>
          )}

          <CartSheet
            initialCart={cart}
            freeShippingThresholdPkr={brand.freeShippingThresholdPkr || 7000}
          />
        </div>
      </div>
    </header>
  );
}
