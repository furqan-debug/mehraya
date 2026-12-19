"use client";

import * as React from "react";
import Link from "next/link";
import type { BrandConfig } from "@/config/brand.config";
import { MehrayaMonogram, MehrayaWordmark } from "@/components/shared/mehraya-logo";

export function StorefrontFooter({
  brand,
  categories,
}: {
  brand: BrandConfig;
  categories: Array<{ id: number; name: string; slug: string }>;
}) {
  const [email, setEmail] = React.useState("");
  const [subscribed, setSubscribed] = React.useState(false);

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  }

  return (
    <footer className="mt-24">
      {/* Slide 12 Dark Mocha Newsletter & Maison Band */}
      <section className="relative overflow-hidden border-t border-[#aba093]/40 bg-[#3e3327] text-[#e7e2db]">
        <MehrayaMonogram
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 -bottom-16 h-72 w-auto text-[#e7e2db]/[0.04]"
        />
        <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-8 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:px-10">
          <div className="space-y-3">
            <MehrayaWordmark className="h-8 w-auto text-[#e7e2db]" />
            <p className="font-serif text-sm italic text-[#e7e2db]/80">
              {brand.tagline}
            </p>
          </div>

          <div className="w-full max-w-md space-y-2.5">
            <p className="luxury-eyebrow text-[#e7e2db]">
              Join Our Private List
            </p>
            <p className="text-xs text-[#e7e2db]/75">
              Be the first to know about seasonal collections, limited ceramic
              editions, and private previews.
            </p>
            {subscribed ? (
              <p className="border border-[#aba093]/40 bg-[#13100c]/40 px-4 py-3 text-xs text-[#e7e2db]">
                Thank you for joining Maison Mehraya.
              </p>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2 pt-1">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your Email Address"
                  className="h-11 flex-1 rounded-[2px] border border-[#aba093]/50 bg-[#e7e2db] px-4 text-xs text-[#13100c] placeholder:text-[#6c6052] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-11 rounded-[2px] bg-[#13100c] px-6 text-[11px] font-medium uppercase tracking-[0.18em] text-[#e7e2db] transition-colors hover:bg-[#13100c]/85 cursor-pointer"
                >
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Deep Espresso (#13100c) Architectural Footer */}
      <div className="bg-[#13100c] text-[#e7e2db]">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
            <div className="md:col-span-4 space-y-4">
              <p className="text-[10px] uppercase tracking-[0.34em] text-[#aba093]">
                {brand.descriptor || "LUXURY HOME DÉCOR"}
              </p>
              <p className="font-serif text-base italic leading-relaxed text-[#e7e2db]/90">
                &ldquo;More than just décor, Mehraya is a celebration of
                elegance, thoughtful details, and the beauty of living.&rdquo;
              </p>
              <div className="space-y-1 pt-2 text-xs text-[#aba093]">
                <p>{brand.address}</p>
                <p>{brand.supportEmail}</p>
                <p>{brand.supportPhone}</p>
              </div>
            </div>

            <div className="md:col-span-3">
              <h4 className="luxury-eyebrow text-[#aba093]">Collections</h4>
              <ul className="mt-5 space-y-3 text-xs text-[#e7e2db]/80">
                <li>
                  <Link
                    href="/products"
                    className="transition-colors hover:text-[#e7e2db]"
                  >
                    All Décor Pieces
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products?newArrival=1"
                    className="transition-colors hover:text-[#e7e2db]"
                  >
                    New Season Arrivals
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products?bestseller=1"
                    className="transition-colors hover:text-[#e7e2db]"
                  >
                    Signature Bestsellers
                  </Link>
                </li>
                {categories.slice(0, 5).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/categories/${cat.slug}`}
                      className="transition-colors hover:text-[#e7e2db]"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2">
              <h4 className="luxury-eyebrow text-[#aba093]">Client Care</h4>
              <ul className="mt-5 space-y-3 text-xs text-[#e7e2db]/80">
                <li>
                  <Link
                    href="/about"
                    className="transition-colors hover:text-[#e7e2db]"
                  >
                    Our Story & Philosophy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/track"
                    className="transition-colors hover:text-[#e7e2db]"
                  >
                    Track Your Order
                  </Link>
                </li>
                <li>
                  <Link
                    href="/account/orders"
                    className="transition-colors hover:text-[#e7e2db]"
                  >
                    Order History
                  </Link>
                </li>
                <li>
                  <Link
                    href="/account/addresses"
                    className="transition-colors hover:text-[#e7e2db]"
                  >
                    Address Book
                  </Link>
                </li>
                <li>
                  <Link
                    href="/cart"
                    className="transition-colors hover:text-[#e7e2db]"
                  >
                    Shopping Bag
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h4 className="luxury-eyebrow text-[#aba093]">
                Pakistan Concierge
              </h4>
              <ul className="mt-5 space-y-2.5 text-xs text-[#e7e2db]/75">
                <li>Protective Rigid Gift-Box Packaging</li>
                <li>Complimentary Delivery Over PKR 7,000</li>
                <li>Cash on Delivery (COD) Nationwide</li>
                <li>Direct Bank Transfer & Raast</li>
              </ul>
              <div className="mt-5 pt-3 border-t border-[#3e3327]">
                <Link
                  href="/admin"
                  className="text-[11px] uppercase tracking-[0.16em] text-[#aba093] transition-colors hover:text-[#e7e2db]"
                >
                  Maison Administration →
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-[#3e3327] pt-6 text-[11px] text-[#aba093] sm:flex-row">
            <p>
              © {new Date().getFullYear()} {brand.legalName}. All rights
              reserved.
            </p>
            <p className="tracking-[0.16em] uppercase text-[10px]">
              {brand.philosophy}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
