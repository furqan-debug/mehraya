"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Menu, PackageSearch, Search, User, X } from "lucide-react";
import type { BrandConfig } from "@/config/brand.config";
import { MehrayaMonogram, MehrayaWordmark } from "@/components/shared/mehraya-logo";

export function MobileNavSheet({
  brand,
  categories,
  isSignedIn,
}: {
  brand: BrandConfig;
  categories: Array<{ id: number; name: string; slug: string }>;
  isSignedIn: boolean;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center text-[#13100c] transition-opacity hover:opacity-70 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5 stroke-[1.5]" />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#13100c]/45 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-full max-w-sm flex-col border-r border-[#aba093] bg-[#e7e2db] text-[#13100c] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#c5bcb0] px-6 py-5">
            <Dialog.Title className="sr-only">Navigation Menu</Dialog.Title>
            <MehrayaWordmark className="h-6 w-auto text-[#13100c]" />
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close menu"
                className="p-1.5 text-[#6c6052] hover:text-[#13100c] cursor-pointer"
              >
                <X className="h-5 w-5 stroke-[1.5]" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
            <form
              action="/products"
              method="GET"
              onSubmit={() => setOpen(false)}
              className="relative"
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6c6052]" />
              <input
                type="search"
                name="q"
                placeholder="Search candles, vases, decor..."
                className="h-11 w-full rounded-[2px] border border-[#aba093] bg-[#f2efe9] pl-10 pr-4 text-xs text-[#13100c] placeholder:text-[#6c6052] focus:border-[#13100c] focus:outline-none"
              />
            </form>

            <nav className="space-y-4">
              <p className="luxury-eyebrow text-[#6c6052]">Maison</p>
              <ul className="space-y-3 font-serif text-xl">
                <li>
                  <Link
                    href="/"
                    onClick={() => setOpen(false)}
                    className="block hover:text-[#3e3327]"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products"
                    onClick={() => setOpen(false)}
                    className="block hover:text-[#3e3327]"
                  >
                    Shop All Pieces
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products?newArrival=1"
                    onClick={() => setOpen(false)}
                    className="block hover:text-[#3e3327]"
                  >
                    New Arrivals
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products?bestseller=1"
                    onClick={() => setOpen(false)}
                    className="block hover:text-[#3e3327]"
                  >
                    Bestsellers
                  </Link>
                </li>
                <li>
                  <Link
                    href="/about"
                    onClick={() => setOpen(false)}
                    className="block hover:text-[#3e3327]"
                  >
                    Our Story
                  </Link>
                </li>
              </ul>
            </nav>

            {categories.length > 0 && (
              <div className="space-y-3 border-t border-[#c5bcb0] pt-6">
                <p className="luxury-eyebrow text-[#6c6052]">Collections</p>
                <ul className="space-y-2.5 text-xs uppercase tracking-[0.14em]">
                  {categories.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/categories/${cat.slug}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between py-1 text-[#3e3327] hover:text-[#13100c]"
                      >
                        <span>{cat.name}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#6c6052]" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2.5 border-t border-[#c5bcb0] pt-6 text-xs uppercase tracking-[0.14em]">
              <Link
                href="/track"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 py-1.5 text-[#3e3327] hover:text-[#13100c]"
              >
                <PackageSearch className="h-4 w-4 stroke-[1.5]" />
                Track Your Order
              </Link>
              <Link
                href={isSignedIn ? "/account" : "/login"}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 py-1.5 text-[#3e3327] hover:text-[#13100c]"
              >
                <User className="h-4 w-4 stroke-[1.5]" />
                {isSignedIn ? "My Account" : "Sign In / Register"}
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-between bg-[#13100c] px-6 py-4 text-[#e7e2db]">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#aba093]">
                {brand.descriptor}
              </p>
              <p className="mt-0.5 text-[11px] text-[#e7e2db]/85">
                {brand.tagline}
              </p>
            </div>
            <MehrayaMonogram className="h-6 w-auto text-[#aba093]" />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
