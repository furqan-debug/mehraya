import Link from "next/link";
import { requireAdminUser } from "@/server/auth/session";
import { listCategories } from "@/server/services/catalog.service";
import { ProductEditor } from "@/components/admin/product-editor";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdminUser("products:manage");
  const categories = await listCategories(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">New Product</h1>
        <Link
          href="/admin/products"
          className="text-xs text-muted-foreground hover:underline"
        >
          ← Back to Products
        </Link>
      </div>
      <ProductEditor categories={categories} />
    </div>
  );
}
