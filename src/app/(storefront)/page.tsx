import Link from "next/link";
import { ArrowRight, Banknote, Gift, Landmark, Truck } from "lucide-react";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { wishlists } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import { getBrandSettings } from "@/server/integrations/config.service";
import {
  listCategories,
  listStorefrontProducts,
} from "@/server/services/catalog.service";
import { HeroShowcase } from "@/components/storefront/hero-showcase";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const CATEGORY_VISUAL_FALLBACKS: Record<string, string> = {
  candles: "/brand/cat-candles.webp",
  "candles-fragrance": "/brand/cat-candles.webp",
  vases: "/brand/cat-vases.webp",
  "vases-vessels": "/brand/cat-vases.webp",
  textiles: "/brand/cat-textiles.webp",
  "throws-textiles": "/brand/cat-textiles.webp",
  decor: "/brand/cat-decor.webp",
  "sculptures-decor": "/brand/cat-decor.webp",
  lighting: "/brand/cat-lighting.webp",
  "ambient-lighting": "/brand/cat-lighting.webp",
};

const FALLBACK_CATEGORY_IMAGES = [
  "/brand/cat-candles.webp",
  "/brand/cat-vases.webp",
  "/brand/cat-textiles.webp",
  "/brand/cat-decor.webp",
  "/brand/cat-lighting.webp",
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const [brand, categories, bestsellers, newArrivals, wishlistRows] =
    await Promise.all([
      getBrandSettings(),
      listCategories(true),
      listStorefrontProducts({ bestseller: true, pageSize: 10 }),
      listStorefrontProducts({ newArrival: true, pageSize: 8 }),
      user
        ? db
            .select({ productId: wishlists.productId })
            .from(wishlists)
            .where(eq(wishlists.userId, user.id))
        : Promise.resolve([]),
    ]);

  const wishlistSet = new Set(wishlistRows.map((w) => w.productId));
  const showcaseCategories = categories.slice(0, 5);

  return (
    <div>
      {/* 1. Slide 12 Sunlit Editorial Hero (01 / 03) */}
      <HeroShowcase />

      {/* 2. Slide 12 5-Column Deep Espresso (#13100c) Visual Category Band */}
      {showcaseCategories.length > 0 && (
        <section className="bg-[#13100c] py-8 sm:py-10">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
              {showcaseCategories.map((cat, idx) => {
                const imgSrc =
                  cat.imageUrl ||
                  CATEGORY_VISUAL_FALLBACKS[cat.slug] ||
                  FALLBACK_CATEGORY_IMAGES[idx % FALLBACK_CATEGORY_IMAGES.length];

                return (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="group relative aspect-[5/4] overflow-hidden border border-[#3e3327] bg-[#241e18]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc}
                      alt={cat.name}
                      className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#13100c]/85 via-[#13100c]/20 to-transparent" />
                    <div className="absolute inset-x-4 bottom-3.5 flex items-center justify-between text-[#e7e2db]">
                      <span className="font-serif text-base tracking-wide sm:text-lg">
                        {cat.name}
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#aba093] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#e7e2db]" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 3. Slide 12 "NEW SEASON — ELEVATE YOUR SPACE" Split Editorial Block */}
      <section className="border-b border-[#c5bcb0] bg-[#e7e2db] py-16 lg:py-24">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="luxury-eyebrow text-[#6c6052]">New Season</p>
              <div className="mt-3 h-[1px] w-10 bg-[#6c6052]" />
            </div>

            <h2 className="font-serif text-3xl font-normal uppercase leading-[1.14] tracking-[0.02em] text-[#13100c] sm:text-4xl">
              Elevate
              <br />
              Your Space
            </h2>

            <p className="max-w-md text-sm font-light leading-relaxed text-[#3e3327]">
              Discover our curated collection of timeless home décor pieces.
              Through sophisticated textures, natural stone finishes, and warm
              candlelight, Mehraya transforms ordinary rooms into serene living
              experiences.
            </p>

            <div className="pt-1">
              <Button asChild size="lg">
                <Link href="/products">
                  Explore More <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative overflow-hidden border border-[#c5bcb0] bg-[#ddd6cc]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/hero-atelier.webp"
                alt="Mehraya curated interior living space"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Slide 12 Bestsellers Showcase (Warm Alabaster Band + Horizontal Rule) */}
      <section className="border-b border-[#c5bcb0] bg-[#f0ece4] py-16 lg:py-20">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <h2 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#13100c] sm:text-sm">
                Bestsellers
              </h2>
              <span className="hidden sm:block h-[1px] w-16 bg-[#aba093]" />
            </div>
            <Link
              href="/products?bestseller=1"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#3e3327] transition-colors hover:text-[#13100c]"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-5">
            {bestsellers.items.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                initialWishlisted={wishlistSet.has(product.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Slide 9 Brand Philosophy Triptych (Our Vision · Our Mission · Our Brand Promise) */}
      <section className="border-b border-[#c5bcb0] bg-[#e7e2db] py-16 lg:py-24">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-xl text-center space-y-2 mb-12">
            <p className="luxury-eyebrow text-[#6c6052]">Maison Philosophy</p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#13100c]">
              {brand.philosophy}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Vision — Muted Beige Panel */}
            <div className="flex flex-col justify-center border border-[#aba093] bg-[#cbc1b4]/65 px-8 py-12 text-center">
              <h3 className="font-serif text-xl font-medium text-[#13100c]">
                Our Vision
              </h3>
              <p className="mt-4 text-xs leading-[1.85] text-[#3e3327]">
                {brand.vision}
              </p>
            </div>

            {/* Mission — Deep Espresso Centerpiece Panel */}
            <div className="flex flex-col justify-center bg-[#13100c] px-8 py-12 text-center text-[#e7e2db] shadow-sm">
              <h3 className="font-serif text-xl font-medium text-[#c9a97e]">
                Our Mission
              </h3>
              <p className="mt-4 text-xs leading-[1.85] text-[#e7e2db]/85">
                {brand.mission}
              </p>
            </div>

            {/* Brand Promise — Muted Beige Panel */}
            <div className="flex flex-col justify-center border border-[#aba093] bg-[#cbc1b4]/65 px-8 py-12 text-center">
              <h3 className="font-serif text-xl font-medium text-[#13100c]">
                Our Brand Promise
              </h3>
              <p className="mt-4 text-xs leading-[1.85] text-[#3e3327]">
                {brand.promise}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. New Arrivals & Pakistan Concierge Assurances */}
      <section className="mx-auto max-w-[1380px] px-4 pt-16 sm:px-6 lg:px-10 lg:pt-20">
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#13100c] sm:text-sm">
              New Arrivals
            </h2>
            <span className="hidden sm:block h-[1px] w-16 bg-[#aba093]" />
          </div>
          <Link
            href="/products?newArrival=1"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#3e3327] transition-colors hover:text-[#13100c]"
          >
            Explore New <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 lg:gap-x-6">
          {newArrivals.items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              initialWishlisted={wishlistSet.has(product.id)}
            />
          ))}
        </div>

        {/* Service & Delivery Strip */}
        <div className="mt-20 grid grid-cols-1 gap-4 border-t border-[#c5bcb0] pt-12 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Gift,
              title: "Signature Rigid Packaging",
              desc: "Cushioned luxury gift boxes engineered for fragile ceramics & glass",
            },
            {
              icon: Truck,
              title: "Nationwide Delivery",
              desc: "Complimentary across Pakistan on orders over PKR 7,000",
            },
            {
              icon: Banknote,
              title: "Cash on Delivery",
              desc: "Pay seamlessly in PKR upon doorstep arrival nationwide",
            },
            {
              icon: Landmark,
              title: "Bank Transfer & Raast",
              desc: "Instant IBFT & Raast details with dedicated receipt verification",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3.5 border border-[#c5bcb0] bg-[#f2efe9] p-5"
            >
              <item.icon className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.5] text-[#3e3327]" />
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#13100c]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6c6052]">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
