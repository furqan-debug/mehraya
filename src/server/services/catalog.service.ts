import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  ne,
  sql,
} from "drizzle-orm";
import { ulid } from "ulid";
import { db } from "@/server/db";
import {
  categories,
  inventoryMovements,
  productCategories,
  productImages,
  productOptions,
  products,
  productVariants,
  type ProductStatus,
} from "@/server/db/schema";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "@/server/audit";

export interface StorefrontProductCard {
  id: number;
  publicId: string;
  slug: string;
  title: string;
  subtitle: string | null;
  basePricePaisas: number;
  compareAtPricePaisas: number | null;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  primaryImageUrl: string | null;
  primaryImageAlt: string;
  totalStock: number;
  defaultVariantId: number | null;
  variantCount: number;
  categoryNames: string[];
}

export interface ProductQueryParams {
  q?: string;
  categorySlug?: string;
  minPricePaisas?: number;
  maxPricePaisas?: number;
  inStockOnly?: boolean;
  featured?: boolean;
  bestseller?: boolean;
  newArrival?: boolean;
  sort?: "featured" | "newest" | "price_asc" | "price_desc";
  page?: number;
  pageSize?: number;
}

export async function listStorefrontProducts(
  params: ProductQueryParams = {}
): Promise<{
  items: StorefrontProductCard[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, params.pageSize ?? 12));
  const offset = (page - 1) * pageSize;

  const conditions = [
    eq(products.status, "active"),
    isNull(products.deletedAt),
  ];

  if (params.featured) conditions.push(eq(products.isFeatured, true));
  if (params.bestseller) conditions.push(eq(products.isBestseller, true));
  if (params.newArrival) conditions.push(eq(products.isNewArrival, true));
  if (typeof params.minPricePaisas === "number") {
    conditions.push(gte(products.basePricePaisas, params.minPricePaisas));
  }
  if (typeof params.maxPricePaisas === "number") {
    conditions.push(lte(products.basePricePaisas, params.maxPricePaisas));
  }

  if (params.categorySlug) {
    const catRows = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, params.categorySlug))
      .limit(1);
    if (!catRows[0]) {
      return { items: [], total: 0, page, pageSize, totalPages: 0 };
    }
    const catId = catRows[0].id;
    const childCats = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.parentId, catId));
    const targetCatIds = [catId, ...childCats.map((c) => c.id)];

    const matchingLinks = await db
      .select({ productId: productCategories.productId })
      .from(productCategories)
      .where(inArray(productCategories.categoryId, targetCatIds));

    if (matchingLinks.length === 0) {
      return { items: [], total: 0, page, pageSize, totalPages: 0 };
    }
    conditions.push(
      inArray(
        products.id,
        matchingLinks.map((m) => m.productId)
      )
    );
  }

  if (params.q?.trim()) {
    const term = params.q.trim();
    const likePattern = `%${term}%`;
    conditions.push(
      sql`(
        to_tsvector('simple', coalesce(${products.title}, '') || ' ' || coalesce(${products.subtitle}, '') || ' ' || coalesce(${products.description}, ''))
        @@ plainto_tsquery('simple', ${term})
        OR ${products.title} ILIKE ${likePattern}
        OR ${products.subtitle} ILIKE ${likePattern}
      )`
    );
  }

  if (params.inStockOnly) {
    conditions.push(
      sql`EXISTS (
        SELECT 1 FROM product_variants pv
        WHERE pv.product_id = ${products.id}
          AND pv.is_active = true
          AND pv.stock_quantity > 0
      )`
    );
  }

  const whereClause = and(...conditions);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(whereClause);

  const orderByClause =
    params.sort === "price_asc"
      ? [asc(products.basePricePaisas), desc(products.createdAt)]
      : params.sort === "price_desc"
        ? [desc(products.basePricePaisas), desc(products.createdAt)]
        : params.sort === "newest"
          ? [desc(products.createdAt)]
          : [desc(products.isFeatured), desc(products.isBestseller), desc(products.createdAt)];

  const productRows = await db
    .select()
    .from(products)
    .where(whereClause)
    .orderBy(...orderByClause)
    .limit(pageSize)
    .offset(offset);

  if (productRows.length === 0) {
    return {
      items: [],
      total: count,
      page,
      pageSize,
      totalPages: Math.ceil(count / pageSize),
    };
  }

  const productIds = productRows.map((p) => p.id);

  const [images, variants, catLinks] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(
        and(
          inArray(productVariants.productId, productIds),
          eq(productVariants.isActive, true)
        )
      )
      .orderBy(asc(productVariants.id)),
    db
      .select({
        productId: productCategories.productId,
        categoryName: categories.name,
      })
      .from(productCategories)
      .innerJoin(categories, eq(productCategories.categoryId, categories.id))
      .where(inArray(productCategories.productId, productIds)),
  ]);

  const items: StorefrontProductCard[] = productRows.map((p) => {
    const pImages = images.filter((i) => i.productId === p.id);
    const pVariants = variants.filter((v) => v.productId === p.id);
    const totalStock = pVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
    const firstInStock = pVariants.find((v) => v.stockQuantity > 0) ?? pVariants[0];
    const minPrice =
      pVariants.length > 0
        ? Math.min(...pVariants.map((v) => v.pricePaisas))
        : p.basePricePaisas;

    return {
      id: p.id,
      publicId: p.publicId,
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle,
      basePricePaisas: minPrice,
      compareAtPricePaisas:
        firstInStock?.compareAtPricePaisas ?? p.compareAtPricePaisas,
      isFeatured: p.isFeatured,
      isBestseller: p.isBestseller,
      isNewArrival: p.isNewArrival,
      primaryImageUrl: pImages[0]?.url ?? null,
      primaryImageAlt: pImages[0]?.altText || p.title,
      totalStock,
      defaultVariantId: firstInStock?.id ?? null,
      variantCount: pVariants.length,
      categoryNames: catLinks
        .filter((c) => c.productId === p.id)
        .map((c) => c.categoryName),
    };
  });

  return {
    items,
    total: count,
    page,
    pageSize,
    totalPages: Math.ceil(count / pageSize),
  };
}

export async function getProductBySlug(slug: string) {
  const rows = await db
    .select()
    .from(products)
    .where(
      and(
        eq(products.slug, slug),
        eq(products.status, "active"),
        isNull(products.deletedAt)
      )
    )
    .limit(1);

  const product = rows[0];
  if (!product) return null;

  const [images, options, variants, linkedCategories] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, product.id))
      .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
    db
      .select()
      .from(productOptions)
      .where(eq(productOptions.productId, product.id))
      .orderBy(asc(productOptions.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(
        and(
          eq(productVariants.productId, product.id),
          eq(productVariants.isActive, true)
        )
      )
      .orderBy(asc(productVariants.id)),
    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
      })
      .from(productCategories)
      .innerJoin(categories, eq(productCategories.categoryId, categories.id))
      .where(eq(productCategories.productId, product.id)),
  ]);

  // Related products in the same categories (or latest active)
  const categoryIds = linkedCategories.map((c) => c.id);
  let relatedIds: number[] = [];
  if (categoryIds.length > 0) {
    const relLinks = await db
      .select({ productId: productCategories.productId })
      .from(productCategories)
      .where(
        and(
          inArray(productCategories.categoryId, categoryIds),
          ne(productCategories.productId, product.id)
        )
      )
      .limit(8);
    relatedIds = Array.from(new Set(relLinks.map((r) => r.productId)));
  }

  let relatedCards: StorefrontProductCard[] = [];
  if (relatedIds.length > 0) {
    const relProducts = await listStorefrontProducts({ pageSize: 4 });
    const exactMatch = await db
      .select()
      .from(products)
      .where(
        and(
          inArray(products.id, relatedIds),
          eq(products.status, "active"),
          isNull(products.deletedAt)
        )
      )
      .limit(4);

    if (exactMatch.length > 0) {
      const ids = exactMatch.map((p) => p.id);
      const [relImages, relVariants] = await Promise.all([
        db
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, ids))
          .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
        db
          .select()
          .from(productVariants)
          .where(
            and(
              inArray(productVariants.productId, ids),
              eq(productVariants.isActive, true)
            )
          ),
      ]);

      relatedCards = exactMatch.map((p) => {
        const imgs = relImages.filter((i) => i.productId === p.id);
        const vars = relVariants.filter((v) => v.productId === p.id);
        return {
          id: p.id,
          publicId: p.publicId,
          slug: p.slug,
          title: p.title,
          subtitle: p.subtitle,
          basePricePaisas:
            vars.length > 0
              ? Math.min(...vars.map((v) => v.pricePaisas))
              : p.basePricePaisas,
          compareAtPricePaisas: p.compareAtPricePaisas,
          isFeatured: p.isFeatured,
          isBestseller: p.isBestseller,
          isNewArrival: p.isNewArrival,
          primaryImageUrl: imgs[0]?.url ?? null,
          primaryImageAlt: imgs[0]?.altText || p.title,
          totalStock: vars.reduce((s, v) => s + v.stockQuantity, 0),
          defaultVariantId: vars[0]?.id ?? null,
          variantCount: vars.length,
          categoryNames: [],
        };
      });
    } else {
      relatedCards = relProducts.items.filter((i) => i.id !== product.id).slice(0, 4);
    }
  }

  return {
    ...product,
    images,
    options,
    variants,
    categories: linkedCategories,
    relatedProducts: relatedCards,
  };
}

export async function listCategories(onlyActive = true) {
  const rows = await db
    .select()
    .from(categories)
    .where(onlyActive ? eq(categories.isActive, true) : undefined)
    .orderBy(asc(categories.sortOrder), asc(categories.name));

  const counts = await db
    .select({
      categoryId: productCategories.categoryId,
      count: sql<number>`count(*)::int`,
    })
    .from(productCategories)
    .innerJoin(products, eq(productCategories.productId, products.id))
    .where(and(eq(products.status, "active"), isNull(products.deletedAt)))
    .groupBy(productCategories.categoryId);

  const countMap = new Map(counts.map((c) => [c.categoryId, c.count]));
  return rows.map((c) => ({
    ...c,
    productCount: countMap.get(c.id) ?? 0,
  }));
}

// ---------------------------------------------------------------------------
// Admin Catalog Operations
// ---------------------------------------------------------------------------

export async function adminListProducts(query?: string) {
  const conditions = [isNull(products.deletedAt)];
  if (query?.trim()) {
    const like = `%${query.trim()}%`;
    conditions.push(
      sql`(${products.title} ILIKE ${like} OR ${products.slug} ILIKE ${like})`
    );
  }

  const rows = await db
    .select()
    .from(products)
    .where(and(...conditions))
    .orderBy(desc(products.updatedAt));

  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);

  const [images, variants] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, ids))
      .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, ids)),
  ]);

  return rows.map((p) => {
    const pVars = variants.filter((v) => v.productId === p.id);
    const pImg = images.find((i) => i.productId === p.id);
    return {
      ...p,
      primaryImageUrl: pImg?.url ?? null,
      variantCount: pVars.length,
      totalStock: pVars.reduce((sum, v) => sum + v.stockQuantity, 0),
      lowStockCount: pVars.filter((v) => v.stockQuantity <= v.lowStockThreshold)
        .length,
    };
  });
}

export async function adminGetProductById(id: number) {
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), isNull(products.deletedAt)))
    .limit(1);
  if (!rows[0]) return null;

  const [images, options, variants, cats] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select()
      .from(productOptions)
      .where(eq(productOptions.productId, id))
      .orderBy(asc(productOptions.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.id)),
    db
      .select({ categoryId: productCategories.categoryId })
      .from(productCategories)
      .where(eq(productCategories.productId, id)),
  ]);

  return {
    ...rows[0],
    images,
    options,
    variants,
    categoryIds: cats.map((c) => c.categoryId),
  };
}

export interface UpsertProductInput {
  id?: number;
  title: string;
  slug?: string;
  subtitle?: string | null;
  description: string;
  status: ProductStatus;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  tags: string[];
  specifications?: Record<string, string> | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  categoryIds: number[];
  images: Array<{ url: string; altText: string; isPrimary?: boolean }>;
  options: Array<{ name: string; values: string[] }>;
  variants: Array<{
    id?: number;
    sku: string;
    title: string;
    optionValues: Record<string, string>;
    pricePaisas: number;
    compareAtPricePaisas?: number | null;
    costPricePaisas?: number | null;
    weightGrams: number;
    stockQuantity: number;
    lowStockThreshold: number;
    isActive: boolean;
  }>;
}

export async function adminUpsertProduct(
  actorUserId: number,
  input: UpsertProductInput
): Promise<number> {
  if (input.variants.length === 0) {
    throw new Error("A product must have at least one variant.");
  }

  const basePricePaisas = Math.min(...input.variants.map((v) => v.pricePaisas));
  const compareAtPricePaisas =
    input.variants.find((v) => v.compareAtPricePaisas)?.compareAtPricePaisas ??
    null;
  const computedSlug = slugify(input.slug?.trim() || input.title);

  const productId = await db.transaction(async (tx) => {
    let targetId = input.id;

    if (targetId) {
      await tx
        .update(products)
        .set({
          title: input.title.trim(),
          slug: computedSlug,
          subtitle: input.subtitle?.trim() || null,
          description: input.description,
          status: input.status,
          basePricePaisas,
          compareAtPricePaisas,
          isFeatured: input.isFeatured,
          isBestseller: input.isBestseller,
          isNewArrival: input.isNewArrival,
          tags: input.tags,
          specifications: input.specifications ?? null,
          seoTitle: input.seoTitle?.trim() || null,
          seoDescription: input.seoDescription?.trim() || null,
          updatedAt: new Date(),
        })
        .where(eq(products.id, targetId));
    } else {
      const [created] = await tx
        .insert(products)
        .values({
          publicId: ulid(),
          title: input.title.trim(),
          slug: computedSlug,
          subtitle: input.subtitle?.trim() || null,
          description: input.description,
          status: input.status,
          basePricePaisas,
          compareAtPricePaisas,
          isFeatured: input.isFeatured,
          isBestseller: input.isBestseller,
          isNewArrival: input.isNewArrival,
          tags: input.tags,
          specifications: input.specifications ?? null,
          seoTitle: input.seoTitle?.trim() || null,
          seoDescription: input.seoDescription?.trim() || null,
        })
        .returning({ id: products.id });
      targetId = created.id;
    }

    // Categories
    await tx
      .delete(productCategories)
      .where(eq(productCategories.productId, targetId));
    if (input.categoryIds.length > 0) {
      await tx.insert(productCategories).values(
        Array.from(new Set(input.categoryIds)).map((categoryId) => ({
          productId: targetId!,
          categoryId,
        }))
      );
    }

    // Images
    await tx.delete(productImages).where(eq(productImages.productId, targetId));
    if (input.images.length > 0) {
      await tx.insert(productImages).values(
        input.images.map((img, idx) => ({
          productId: targetId!,
          url: img.url,
          altText: img.altText || input.title,
          sortOrder: idx,
          isPrimary: img.isPrimary ?? idx === 0,
        }))
      );
    }

    // Options
    await tx
      .delete(productOptions)
      .where(eq(productOptions.productId, targetId));
    if (input.options.length > 0) {
      await tx.insert(productOptions).values(
        input.options.map((opt, idx) => ({
          productId: targetId!,
          name: opt.name,
          values: opt.values,
          sortOrder: idx,
        }))
      );
    }

    // Variants (upsert existing by ID, create new ones)
    for (const v of input.variants) {
      if (v.id) {
        await tx
          .update(productVariants)
          .set({
            sku: v.sku.trim().toUpperCase(),
            title: v.title.trim(),
            optionValues: v.optionValues,
            pricePaisas: v.pricePaisas,
            compareAtPricePaisas: v.compareAtPricePaisas ?? null,
            costPricePaisas: v.costPricePaisas ?? null,
            weightGrams: v.weightGrams,
            stockQuantity: v.stockQuantity,
            lowStockThreshold: v.lowStockThreshold,
            isActive: v.isActive,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(productVariants.id, v.id),
              eq(productVariants.productId, targetId)
            )
          );
      } else {
        const [createdVar] = await tx
          .insert(productVariants)
          .values({
            productId: targetId,
            sku: v.sku.trim().toUpperCase(),
            title: v.title.trim(),
            optionValues: v.optionValues,
            pricePaisas: v.pricePaisas,
            compareAtPricePaisas: v.compareAtPricePaisas ?? null,
            costPricePaisas: v.costPricePaisas ?? null,
            weightGrams: v.weightGrams,
            stockQuantity: v.stockQuantity,
            lowStockThreshold: v.lowStockThreshold,
            isActive: v.isActive,
          })
          .returning({ id: productVariants.id });

        if (v.stockQuantity > 0) {
          await tx.insert(inventoryMovements).values({
            variantId: createdVar.id,
            actorUserId,
            changeQuantity: v.stockQuantity,
            balanceAfter: v.stockQuantity,
            reason: "initial_stock",
            note: "Initial variant stock on creation",
          });
        }
      }
    }

    return targetId;
  });

  await recordAuditLog({
    actorUserId,
    action: input.id ? "product.updated" : "product.created",
    entityType: "product",
    entityId: productId,
    metadata: { title: input.title, slug: computedSlug },
  });

  return productId;
}

export async function adminSoftDeleteProduct(
  actorUserId: number,
  productId: number
): Promise<void> {
  await db
    .update(products)
    .set({ deletedAt: new Date(), status: "archived", updatedAt: new Date() })
    .where(eq(products.id, productId));

  await recordAuditLog({
    actorUserId,
    action: "product.deleted",
    entityType: "product",
    entityId: productId,
  });
}

export async function adminUpsertCategory(
  actorUserId: number,
  input: {
    id?: number;
    name: string;
    slug?: string;
    description?: string | null;
    imageUrl?: string | null;
    parentId?: number | null;
    isFeatured: boolean;
    isActive: boolean;
    sortOrder: number;
  }
): Promise<number> {
  const computedSlug = slugify(input.slug?.trim() || input.name);

  if (input.id) {
    await db
      .update(categories)
      .set({
        name: input.name.trim(),
        slug: computedSlug,
        description: input.description?.trim() || null,
        imageUrl: input.imageUrl?.trim() || null,
        parentId: input.parentId ?? null,
        isFeatured: input.isFeatured,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, input.id));

    await recordAuditLog({
      actorUserId,
      action: "category.updated",
      entityType: "category",
      entityId: input.id,
      metadata: { name: input.name },
    });
    return input.id;
  }

  const [created] = await db
    .insert(categories)
    .values({
      name: input.name.trim(),
      slug: computedSlug,
      description: input.description?.trim() || null,
      imageUrl: input.imageUrl?.trim() || null,
      parentId: input.parentId ?? null,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    })
    .returning({ id: categories.id });

  await recordAuditLog({
    actorUserId,
    action: "category.created",
    entityType: "category",
    entityId: created.id,
    metadata: { name: input.name },
  });
  return created.id;
}

export async function adminDeleteCategory(
  actorUserId: number,
  categoryId: number
): Promise<void> {
  await db.delete(categories).where(eq(categories.id, categoryId));
  await recordAuditLog({
    actorUserId,
    action: "category.deleted",
    entityType: "category",
    entityId: categoryId,
  });
}
