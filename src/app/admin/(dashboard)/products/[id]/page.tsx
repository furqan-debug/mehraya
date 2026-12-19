import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminUser } from "@/server/auth/session";
import {
  adminGetProductById,
  listCategories,
} from "@/server/services/catalog.service";
import { ProductEditor } from "@/components/admin/product-editor";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminUser("products:manage");
  const { id } = await params;
  const [product, categories] = await Promise.all([
    adminGetProductById(Number(id)),
    listCategories(false),
  ]);

  if (!product) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-normal text-[#13100c]">
            Edit Product
          </h1>
          <p className="text-xs text-muted-foreground">{product.title}</p>
        </div>
        <Link
          href="/admin/products"
          className="text-xs text-muted-foreground hover:underline"
        >
          ← Back to Products
        </Link>
      </div>
      <ProductEditor categories={categories} initial={product} />
    </div>
  );
}
