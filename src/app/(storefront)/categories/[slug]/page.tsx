import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { categories, wishlists } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import { listStorefrontProducts } from "@/server/services/catalog.service";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [category] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);

  if (!category || !category.isActive) {
    notFound();
  }

  const user = await getCurrentUser();
  const [result, wishlistRows] = await Promise.all([
    listStorefrontProducts({ categorySlug: slug, pageSize: 24 }),
    user
      ? db
          .select({ productId: wishlists.productId })
          .from(wishlists)
          .where(eq(wishlists.userId, user.id))
      : Promise.resolve([]),
  ]);

  const wishlistSet = new Set(wishlistRows.map((w) => w.productId));

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <p className="text-xs text-muted-foreground">
          <Link href="/" className="hover:underline">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/products" className="hover:underline">
            Products
          </Link>{" "}
          / <span className="text-foreground">{category.name}</span>
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {category.description}
          </p>
        )}
      </div>

      {result.items.length === 0 ? (
        <div className="mt-12 rounded-xl border border-dashed border-border py-20 text-center">
          <p className="text-sm font-medium">No products in this category yet</p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link href="/products">Browse All Products</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
          {result.items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              initialWishlisted={wishlistSet.has(product.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
