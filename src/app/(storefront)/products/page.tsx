import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const categorySlug =
    typeof sp.category === "string" ? sp.category : undefined;
  const sort = (typeof sp.sort === "string" ? sp.sort : "featured") as
    | "featured"
    | "newest"
    | "price_asc"
    | "price_desc";
  const minPkr =
    typeof sp.minPrice === "string" && sp.minPrice
      ? Number(sp.minPrice)
      : undefined;
  const maxPkr =
    typeof sp.maxPrice === "string" && sp.maxPrice
      ? Number(sp.maxPrice)
      : undefined;
  const inStockOnly = sp.inStock === "1";
  const bestseller = sp.bestseller === "1";
  const newArrival = sp.newArrival === "1";
  const page =
    typeof sp.page === "string" ? Math.max(1, Number(sp.page) || 1) : 1;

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

  const headingTitle = q
    ? `Results for "${q}"`
    : bestseller
      ? "Signature Bestsellers"
      : newArrival
        ? "New Season Collection"
        : "The Catalogue";

  const filterForm = (
    <form
      action="/products"
      method="GET"
      className="space-y-5 border border-[#c5bcb0] bg-[#f2efe9] p-6"
    >
      <div className="space-y-2">
        <Label htmlFor="filter-q">Search</Label>
        <Input
          id="filter-q"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Candle, vase, marble, throw..."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-cat">Collection</Label>
        <Select id="filter-cat" name="category" defaultValue={categorySlug ?? ""}>
          <option value="">All Collections</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name} ({c.productCount})
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="filter-sort">Sort By</Label>
        <Select id="filter-sort" name="sort" defaultValue={sort}>
          <option value="featured">Curated Featured</option>
          <option value="newest">Newest Arrivals</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Price Range (PKR)</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            name="minPrice"
            defaultValue={minPkr ?? ""}
            placeholder="Min PKR"
            min={0}
          />
          <Input
            type="number"
            name="maxPrice"
            defaultValue={maxPkr ?? ""}
            placeholder="Max PKR"
            min={0}
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-xs text-[#3e3327] cursor-pointer">
        <input
          type="checkbox"
          name="inStock"
          value="1"
          defaultChecked={inStockOnly}
          className="h-4 w-4 accent-[#13100c]"
        />
        Available in stock only
      </label>

      <div className="flex gap-2 pt-2">
        <Button type="submit" size="sm" className="flex-1">
          Apply
        </Button>
        <Button asChild type="button" variant="outline" size="sm">
          <Link href="/products">Reset</Link>
        </Button>
      </div>
    </form>
  );

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-10">
      {/* Editorial Header */}
      <div className="border-b border-[#c5bcb0] pb-8">
        <p className="luxury-eyebrow text-[#6c6052]">Mehraya Home Décor</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="font-serif text-3xl font-normal text-[#13100c] sm:text-4xl">
            {headingTitle}
          </h1>
          <p className="text-xs uppercase tracking-[0.16em] text-[#6c6052]">
            {result.total} {result.total === 1 ? "Piece" : "Pieces"}
          </p>
        </div>

        {/* Quick Category Filter Strip */}
        {categories.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/products"
              className={`border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                !categorySlug
                  ? "border-[#13100c] bg-[#13100c] text-[#e7e2db]"
                  : "border-[#aba093] bg-[#f2efe9] text-[#3e3327] hover:border-[#13100c]"
              }`}
            >
              All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.slug)}`}
                className={`border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                  categorySlug === cat.slug
                    ? "border-[#13100c] bg-[#13100c] text-[#e7e2db]"
                    : "border-[#aba093] bg-[#f2efe9] text-[#3e3327] hover:border-[#13100c]"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Collapsible Filter Disclosure */}
      <details className="mt-6 lg:hidden border border-[#c5bcb0] bg-[#f2efe9]">
        <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#13100c]">
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filter & Sort
          </span>
          <span className="text-[#6c6052]">+</span>
        </summary>
        <div className="border-t border-[#c5bcb0]">{filterForm}</div>
      </details>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Desktop Filters Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">{filterForm}</aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {result.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-[#c5bcb0] bg-[#f2efe9] py-20 text-center">
              <p className="font-serif text-xl text-[#13100c]">
                No pieces match your current selection
              </p>
              <p className="mt-1.5 text-xs text-[#6c6052]">
                Adjust your search criteria or browse the full Mehraya
                collection.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-5">
                <Link href="/products">Reset Filters</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:gap-x-6">
                {result.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    initialWishlisted={wishlistSet.has(product.id)}
                  />
                ))}
              </div>

              {result.totalPages > 1 && (
                <div className="mt-14 flex items-center justify-between border-t border-[#c5bcb0] pt-6 text-xs">
                  <span className="uppercase tracking-[0.14em] text-[#6c6052]">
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
