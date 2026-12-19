import { requireAdminUser } from "@/server/auth/session";
import {
  listInventoryVariants,
  listRecentInventoryMovements,
} from "@/server/services/inventory.service";
import { adminAdjustStockAction } from "@/server/actions/admin.actions";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminUser("inventory:manage");
  const sp = await searchParams;
  const onlyLow = sp.lowStock === "1";

  const [variants, movements] = await Promise.all([
    listInventoryVariants(onlyLow),
    listRecentInventoryMovements(25),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-normal text-[#13100c]">
            Inventory & Stock Ledger
          </h1>
          <p className="text-xs text-muted-foreground">
            Atomic stock adjustments with immutable audit movements.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-muted-foreground">
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Product / Variant</th>
                <th className="px-4 py-3 font-medium">Available Stock</th>
                <th className="px-4 py-3 font-medium">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {variants.map((v) => (
                <tr key={v.variantId}>
                  <td className="px-4 py-3 font-mono font-medium">{v.sku}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{v.productTitle}</p>
                    <p className="text-muted-foreground">{v.variantTitle}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold tabular-nums">
                      {v.stockQuantity}
                    </span>
                    {v.stockQuantity <= v.lowStockThreshold && (
                      <Badge variant="warning" className="ml-2">
                        Low
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <form
                      action={async (fd) => {
                        "use server";
                        const delta = Number(fd.get("delta") || 0);
                        const note = String(fd.get("note") || "Stock update");
                        if (delta !== 0) {
                          await adminAdjustStockAction({
                            variantId: v.variantId,
                            delta,
                            note,
                          });
                        }
                      }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <Input
                        name="delta"
                        type="number"
                        required
                        placeholder="+10 or -2"
                        className="h-8 w-24 text-xs tabular-nums"
                      />
                      <Input
                        name="note"
                        placeholder="Reason (e.g. Restock)"
                        className="h-8 w-44 text-xs"
                      />
                      <Button type="submit" variant="outline" size="sm">
                        Apply
                      </Button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-[2px] border border-border bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">Recent Stock Movements</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="pb-2 font-medium">SKU</th>
                <th className="pb-2 font-medium">Change</th>
                <th className="pb-2 font-medium">Balance</th>
                <th className="pb-2 font-medium">Reason</th>
                <th className="pb-2 font-medium">Note</th>
                <th className="pb-2 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 font-mono">{m.sku}</td>
                  <td
                    className={`py-2.5 font-semibold tabular-nums ${m.changeQuantity > 0 ? "text-emerald-700" : "text-red-700"}`}
                  >
                    {m.changeQuantity > 0
                      ? `+${m.changeQuantity}`
                      : m.changeQuantity}
                  </td>
                  <td className="py-2.5 tabular-nums">{m.balanceAfter}</td>
                  <td className="py-2.5 capitalize text-muted-foreground">
                    {m.reason.replaceAll("_", " ")}
                  </td>
                  <td className="py-2.5 text-muted-foreground">{m.note}</td>
                  <td className="py-2.5 text-muted-foreground">
                    {formatDateTime(m.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
