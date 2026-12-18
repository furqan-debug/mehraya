import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { wishlists } from "@/server/db/schema";
import { getCurrentUser } from "@/server/auth/session";
import {
  listCategories,
  listStorefrontProducts,
} from "@/server/services/catalog.service";
import { pkrToPaisas } from "@/lib/pakistan";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const categorySlug = typeof sp.category === "string" ? sp.category : undefined;
  const sort = (
    typeof sp.sort === "string" ? sp.sort : "featured"
  ) as "featured" | "newest" | "price_asc" | "price_desc";
  const minPkr = typeof sp.minPrice === "string" && sp.minPrice ? Number(sp.minPrice) : undefined;
  const maxPkr = typeof sp.maxPrice === "string" && sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const inStockOnly = sp.inStock === "1";
  const bestseller = sp.bestseller === "1";
  const newArrival = sp.newArrival === "1";
  const page = typeof sp.page === "string" ? Math.max(1, Number(sp.page) || 1) : 1;

  const user = await getCurrentUser();
  const [categories, result, wishlistRows] = await Promise.all([
    listCategories(true),
    listStorefrontProducts({
      q,
      categorySlug,
      sort,
      minPricePaisas:
        minPkr !== undefined && Number.isFinite(minPkr)
          ? pkrToPaisas(minPkr)
          : undefined,
      maxPricePaisas:
        maxPkr !== undefined && Number.isFinite(maxPkr)
          ? pkrToPaisas(maxPkr)
          : undefined,
      inStockOnly,
      bestseller,
      newArrival,
      page,
      pageSize: 12,
    }),
    user
      ? db
          .select({ productId: wishlists.productId })
          .from(wishlists)
          .where(eq(wishlists.userId, user.id))
      : Promise.resolve([]),
  ]);

  const wishlistSet = new Set(wishlistRows.map((w) => w.productId));

  function buildPageHref(nextPage: number) {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (categorySlug) qs.set("category", categorySlug);
    if (sort !== "featured") qs.set("sort", sort);
    if (minPkr !== undefined) qs.set("minPrice", String(minPkr));
    if (maxPkr !== undefined) qs.set("maxPrice", String(maxPkr));
    if (inStockOnly) qs.set("inStock", "1");
    if (bestseller) qs.set("bestseller", "1");
    if (newArrival) qs.set("newArrival", "1");
    qs.set("page", String(nextPage));
    return `/products?${qs.toString()}`;
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {q
              ? `Search results for "${q}"`
              : bestseller
                ? "Bestsellers"
                : newArrival
                  ? "New Arrivals"
                  : "All Products"}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {result.total} {result.total === 1 ? "product" : "products"} available
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Filters Sidebar */}
        <aside className="lg:col-span-3">
          <form
            action="/products"
            method="GET"
            className="space-y-5 rounded-lg border border-border bg-surface-subtle p-5"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Search</label>
              <Input
                name="q"
                defaultValue={q ?? ""}
                placeholder="Search title, fabric, SKU..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Category</label>
              <Select name="category" defaultValue={categorySlug ?? ""}>
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name} ({c.productCount})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Sort By</label>
              <Select name="sort" defaultValue={sort}>
                <option value="featured">Featured</option>
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Price Range (PKR)</label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  name="minPrice"
                  defaultValue={minPkr ?? ""}
                  placeholder="Min Rs."
                  min={0}
                />
                <Input
                  type="number"
                  name="maxPrice"
                  defaultValue={maxPkr ?? ""}
                  placeholder="Max Rs."
                  min={0}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                name="inStock"
                value="1"
                defaultChecked={inStockOnly}
                className="h-4 w-4 rounded border-border"
              />
              In stock only
            </label>

            <div className="flex gap-2 pt-2">
              <Button type="submit" size="sm" className="flex-1">
                Apply Filters
              </Button>
              <Button asChild type="button" variant="outline" size="sm">
                <Link href="/products">Reset</Link>
              </Button>
            </div>
          </form>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {result.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-center">
              <p className="text-sm font-medium">No matching products found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try adjusting your search query or clearing filters.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href="/products">Clear Filters</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-6">
                {result.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    initialWishlisted={wishlistSet.has(product.id)}
                  />
                ))}
              </div>

              {result.totalPages > 1 && (
                <div className="mt-12 flex items-center justify-between border-t border-border pt-6 text-xs">
                  <span className="text-muted-foreground">
                    Page {result.page} of {result.totalPages}
                  </span>
                  <div className="flex gap-2">
                    {result.page > 1 && (
                      <Button asChild variant="outline" size="sm">
                        <Link href={buildPageHref(result.page - 1)}>
                          Previous
                        </Link>
                      </Button>
                    )}
                    {result.page < result.totalPages && (
                      <Button asChild variant="outline" size="sm">
                        <Link href={buildPageHref(result.page + 1)}>Next</Link>
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
