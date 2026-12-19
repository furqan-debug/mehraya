import { Trash2 } from "lucide-react";
import { requireAdminUser } from "@/server/auth/session";
import { listCategories } from "@/server/services/catalog.service";
import {
  adminDeleteCategoryAction,
  adminSaveCategoryAction,
} from "@/server/actions/admin.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdminUser("categories:manage");
  const categories = await listCategories(false);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">Categories</h1>
        <p className="text-xs text-muted-foreground">
          Organize storefront navigation and catalog filtering.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 overflow-hidden rounded-[2px] border border-border bg-card">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-muted-foreground">
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Products</th>
                <th className="px-4 py-3 font-medium">Flags</th>
                <th className="px-4 py-3 text-right font-medium">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      /{c.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{c.productCount}</td>
                  <td className="px-4 py-3 space-x-1.5">
                    {c.isFeatured && <Badge variant="secondary">Featured</Badge>}
                    {!c.isActive && <Badge variant="outline">Hidden</Badge>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <form
                      action={async () => {
                        "use server";
                        await adminDeleteCategoryAction(c.id);
                      }}
                    >
                      <Button
                        type="submit"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form
          action={async (fd) => {
            "use server";
            await adminSaveCategoryAction(fd);
          }}
          className="lg:col-span-5 space-y-4 rounded-[2px] border border-border bg-card p-6 h-fit"
        >
          <h2 className="text-sm font-semibold">Add Category</h2>
          <div className="space-y-1.5">
            <Label htmlFor="name">Name *</Label>
            <Input id="name" name="name" required placeholder="e.g. Footwear" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="slug">Slug (optional)</Label>
            <Input id="slug" name="slug" placeholder="footwear" className="font-mono text-xs" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" rows={3} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sortOrder">Sort Order</Label>
            <Input id="sortOrder" name="sortOrder" type="number" defaultValue="10" />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" name="isFeatured" defaultChecked />
            Show in Featured Categories on Homepage
          </label>
          <Button type="submit" className="w-full">
            Create Category
          </Button>
        </form>
      </div>
    </div>
  );
}
