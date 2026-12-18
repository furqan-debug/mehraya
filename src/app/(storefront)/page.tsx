import Link from "next/link";
import { ArrowRight, Banknote, Landmark, ShieldCheck, Truck } from "lucide-react";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { wishlists } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import { getBrandSettings } from "@/server/integrations/config.service";
import {
  listCategories,
  listStorefrontProducts,
} from "@/server/services/catalog.service";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const [brand, categories, bestsellers, newArrivals, wishlistRows] =
    await Promise.all([
      getBrandSettings(),
      listCategories(true),
      listStorefrontProducts({ bestseller: true, pageSize: 4 }),
      listStorefrontProducts({ newArrival: true, pageSize: 4 }),
      user
        ? db
            .select({ productId: wishlists.productId })
            .from(wishlists)
            .where(eq(wishlists.userId, user.id))
        : Promise.resolve([]),
    ]);

  const wishlistSet = new Set(wishlistRows.map((w) => w.productId));
  const featuredCategories = categories.filter((c) => c.isFeatured).slice(0, 4);

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
      {/* Editorial Hero */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface-subtle px-6 py-16 sm:px-12 lg:py-24">
        <div className="max-w-2xl space-y-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {brand.name} · Pakistan Nationwide Store
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
            Thoughtfully crafted essentials, delivered across Pakistan.
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {brand.description}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link href="/products">
                Shop Collection <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/products?newArrival=1">New Arrivals</Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link href="/track">Track an Order</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Promotional / Value Strip */}
      <section className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Truck,
            title: "Nationwide Delivery",
            desc: "Same-city Lahore express & 2–4 day delivery to major cities",
          },
          {
            icon: Banknote,
            title: "Cash on Delivery",
            desc: "Pay in PKR at your doorstep across Pakistan",
          },
          {
            icon: Landmark,
            title: "Bank Transfer / Raast",
            desc: "Direct IBFT & Raast with fast receipt verification",
          },
          {
            icon: ShieldCheck,
            title: "Transparent Tracking",
            desc: "Real-time status timeline & courier consignment tracking",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3 rounded-lg border border-border bg-background p-4"
          >
            <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
            <div>
              <h3 className="text-xs font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Featured Categories */}
      {featuredCategories.length > 0 && (
        <section className="mt-16">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                Shop by Category
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Curated departments built around everyday utility.
              </p>
            </div>
            <Link
              href="/products"
              className="text-xs font-medium text-foreground hover:underline"
            >
              View all →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-border bg-surface-subtle p-6 transition-colors hover:border-foreground/30 hover:bg-background"
              >
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    {cat.productCount} {cat.productCount === 1 ? "item" : "items"}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                      {cat.description}
                    </p>
                  )}
                </div>
                <span className="mt-6 inline-flex items-center gap-1 text-xs font-medium text-foreground">
                  Browse{" "}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Bestsellers */}
      <section className="mt-20">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Bestsellers</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Our most-ordered pieces across Pakistan.
            </p>
          </div>
          <Link
            href="/products?bestseller=1"
            className="text-xs font-medium text-foreground hover:underline"
          >
            Shop bestsellers →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
          {bestsellers.items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              initialWishlisted={wishlistSet.has(product.id)}
            />
          ))}
        </div>
      </section>

      {/* Promotional Coupon Banner */}
      <section className="mt-20 rounded-xl border border-border bg-primary px-6 py-10 text-primary-foreground sm:px-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-widest text-primary-foreground/70">
              First Order Offer
            </p>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              Use code <span className="font-mono underline">WELCOME10</span> for
              10% off orders above Rs. 2,500
            </h2>
            <p className="text-xs text-primary-foreground/80">
              Valid on both Cash on Delivery and Bank Transfer orders nationwide.
            </p>
          </div>
          <Button asChild variant="secondary" size="lg">
            <Link href="/products">Start Shopping</Link>
          </Button>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mt-20">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              New Arrivals
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Fresh releases added to the catalog.
            </p>
          </div>
          <Link
            href="/products?newArrival=1"
            className="text-xs font-medium text-foreground hover:underline"
          >
            View all new →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
          {newArrivals.items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              initialWishlisted={wishlistSet.has(product.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
