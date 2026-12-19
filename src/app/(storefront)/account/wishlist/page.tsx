import Link from "next/link";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/server/db";
import {
  productImages,
  products,
  productVariants,
  wishlists,
} from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AccountWishlistPage() {
  const user = await requireUser("/login");
  const saved = await db
    .select({ product: products })
    .from(wishlists)
    .innerJoin(products, eq(wishlists.productId, products.id))
    .where(eq(wishlists.userId, user.id))
    .orderBy(desc(wishlists.createdAt));

  const productIds = saved.map((s) => s.product.id);
  const [images, variants] =
    productIds.length > 0
      ? await Promise.all([
          db
            .select()
            .from(productImages)
            .where(inArray(productImages.productId, productIds))
            .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
          db
            .select()
            .from(productVariants)
            .where(inArray(productVariants.productId, productIds)),
        ])
      : [[], []];

  const cards = saved.map(({ product }) => {
    const img = images.find((i) => i.productId === product.id);
    const vars = variants.filter((v) => v.productId === product.id);
    return {
      id: product.id,
      publicId: product.publicId,
      slug: product.slug,
      title: product.title,
      subtitle: product.subtitle,
      basePricePaisas:
        vars.length > 0
          ? Math.min(...vars.map((v) => v.pricePaisas))
          : product.basePricePaisas,
      compareAtPricePaisas: product.compareAtPricePaisas,
      isFeatured: product.isFeatured,
      isBestseller: product.isBestseller,
      isNewArrival: product.isNewArrival,
      primaryImageUrl: img?.url ?? null,
      primaryImageAlt: img?.altText || product.title,
      totalStock: vars.reduce((s, v) => s + v.stockQuantity, 0),
      defaultVariantId: vars[0]?.id ?? null,
      variantCount: vars.length,
      categoryNames: [],
    };
  });

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-2xl text-[#13100c]">Curated Wishlist</h2>
      {cards.length === 0 ? (
        <div className="border border-[#c5bcb0] bg-[#f2efe9] py-14 text-center">
          <p className="font-serif text-lg text-[#13100c]">
            Your wishlist is currently empty
          </p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link href="/products">Explore Collections</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          {cards.map((c) => (
            <ProductCard key={c.id} product={c} initialWishlisted={true} />
          ))}
        </div>
      )}
    </div>
  );
}
