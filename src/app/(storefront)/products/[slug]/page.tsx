import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { wishlists } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import { getProductBySlug } from "@/server/services/catalog.service";
import { ProductDetailClient } from "@/components/storefront/product-detail-client";
import { ProductCard } from "@/components/storefront/product-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.seoTitle || product.title,
    description: product.seoDescription || product.subtitle || product.description.slice(0, 155),
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const user = await getCurrentUser();
  let wishlisted = false;
  if (user) {
    const existing = await db
      .select({ id: wishlists.id })
      .from(wishlists)
      .where(
        and(eq(wishlists.userId, user.id), eq(wishlists.productId, product.id))
      )
      .limit(1);
    wishlisted = existing.length > 0;
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: product.variants[0]?.sku,
    offers: {
      "@type": "Offer",
      priceCurrency: "PKR",
      price: (product.basePricePaisas / 100).toFixed(2),
      availability: product.variants.some((v) => v.stockQuantity > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="mb-6 flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:underline">
          Products
        </Link>
        {product.categories[0] && (
          <>
            <span>/</span>
            <Link
              href={`/categories/${product.categories[0].slug}`}
              className="hover:underline"
            >
              {product.categories[0].name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-foreground">{product.title}</span>
      </nav>

      <ProductDetailClient
        productId={product.id}
        title={product.title}
        subtitle={product.subtitle}
        description={product.description}
        specifications={product.specifications}
        images={product.images}
        options={product.options}
        variants={product.variants}
        initialWishlisted={wishlisted}
      />

      {product.relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-border pt-12">
          <h2 className="text-lg font-semibold tracking-tight">
            Related Products
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
            {product.relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
