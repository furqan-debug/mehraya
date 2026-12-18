import Link from "next/link";
import type { BrandConfig } from "@/config/brand.config";
import { BrandLogo } from "@/components/shared/brand-logo";

export function StorefrontFooter({
  brand,
  categories,
}: {
  brand: BrandConfig;
  categories: Array<{ id: number; name: string; slug: string }>;
}) {
  return (
    <footer className="mt-24 border-t border-border bg-surface-subtle">
      <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo brand={brand} />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {brand.description}
            </p>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>{brand.address}</p>
              <p>{brand.supportEmail}</p>
              <p>{brand.supportPhone}</p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Shop
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-muted-foreground">
              <li>
                <Link href="/products" className="hover:text-foreground">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/products?newArrival=1"
                  className="hover:text-foreground"
                >
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link
                  href="/products?bestseller=1"
                  className="hover:text-foreground"
                >
                  Bestsellers
                </Link>
              </li>
              {categories.slice(0, 4).map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="hover:text-foreground"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Customer Care
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-muted-foreground">
              <li>
                <Link href="/track" className="hover:text-foreground">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/account/orders" className="hover:text-foreground">
                  Order History
                </Link>
              </li>
              <li>
                <Link href="/account/addresses" className="hover:text-foreground">
                  Saved Addresses
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-foreground">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Pakistan Commerce
            </h4>
            <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
              <li>Currency: Pakistani Rupee (PKR)</li>
              <li>Cash on Delivery (COD) Nationwide</li>
              <li>Bank Transfer / Raast Verification</li>
              <li>Major Cities & Nationwide Courier Dispatch</li>
            </ul>
            <div className="mt-4">
              <Link
                href="/admin"
                className="text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80"
              >
                Staff Administration Portal
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            © {new Date().getFullYear()} {brand.legalName}. All rights reserved.
          </p>
          <p>Neutral temporary design tokens — ready for brand guidelines.</p>
        </div>
      </div>
    </footer>
  );
}
