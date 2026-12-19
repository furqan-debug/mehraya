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
    <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-[#c5bcb0] pb-8">
        <p className="text-[11px] uppercase tracking-[0.16em] text-[#6c6052]">
          <Link href="/" className="hover:text-[#13100c]">
            Home
          </Link>{" "}
          /{" "}
          <Link href="/products" className="hover:text-[#13100c]">
            Collections
          </Link>{" "}
          / <span className="text-[#13100c]">{category.name}</span>
        </p>
        <h1 className="mt-4 font-serif text-3xl font-normal text-[#13100c] sm:text-5xl">
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-3 max-w-2xl text-sm font-light leading-relaxed text-[#3e3327]">
            {category.description}
          </p>
        )}
      </div>

      {result.items.length === 0 ? (
        <div className="mt-12 border border-[#c5bcb0] bg-[#f2efe9] py-20 text-center">
          <p className="font-serif text-xl text-[#13100c]">
            New pieces arriving shortly in {category.name}
          </p>
          <Button asChild variant="outline" size="sm" className="mt-5">
            <Link href="/products">Explore All Collections</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 lg:gap-x-6">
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
