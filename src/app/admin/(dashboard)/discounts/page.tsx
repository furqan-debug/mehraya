import { desc } from "drizzle-orm";
import { db } from "@/server/db";
import { discounts } from "@/server/db/schema";
import { requireAdminUser } from "@/server/auth/session";
import {
  adminCreateDiscountAction,
  adminToggleDiscountAction,
} from "@/server/actions/admin.actions";
import { formatPKR } from "@/lib/pakistan";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function AdminDiscountsPage() {
  await requireAdminUser("discounts:manage");
  const rows = await db
    .select()
    .from(discounts)
    .orderBy(desc(discounts.createdAt));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">
          Discounts & Coupons
        </h1>
        <p className="text-xs text-muted-foreground">
          Server-enforced promotional codes for percentage, fixed PKR, or free
          shipping offers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 overflow-hidden rounded-[2px] border border-border bg-card">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-muted-foreground">
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Value</th>
                <th className="px-4 py-3 font-medium">Min Spend</th>
                <th className="px-4 py-3 font-medium">Usage</th>
                <th className="px-4 py-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold">{d.code}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {d.description}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums">
                    {d.type === "percentage"
                      ? `${d.value}%`
                      : d.type === "fixed_amount"
                        ? formatPKR(d.value)
                        : "Free Shipping"}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatPKR(d.minOrderPaisas)}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {d.usedCount}
                    {d.usageLimit ? ` / ${d.usageLimit}` : ""}
                    {d.expiresAt && (
                      <span className="block text-[10px] text-muted-foreground">
                        Exp: {formatDate(d.expiresAt)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <form
                      action={async () => {
                        "use server";
                        await adminToggleDiscountAction(d.id, !d.isActive);
                      }}
                    >
                      <button type="submit" className="cursor-pointer">
                        <Badge variant={d.isActive ? "success" : "secondary"}>
                          {d.isActive ? "Active" : "Paused"}
                        </Badge>
                      </button>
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
            await adminCreateDiscountAction(fd);
          }}
          className="lg:col-span-5 space-y-4 rounded-[2px] border border-border bg-card p-6 h-fit"
        >
          <h2 className="text-sm font-semibold">Create Discount Code</h2>
          <div className="space-y-1.5">
            <Label htmlFor="code">Coupon Code *</Label>
            <Input
              id="code"
              name="code"
              required
              placeholder="EID20"
              className="font-mono uppercase"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              name="description"
              placeholder="20% off seasonal sale"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="type">Type</Label>
              <Select id="type" name="type">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed_amount">Fixed Amount (PKR)</option>
                <option value="free_shipping">Free Shipping</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="value">Value (% or PKR)</Label>
              <Input
                id="value"
                name="value"
                type="number"
                min={0}
                defaultValue="10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="minOrderPkr">Min Order (PKR)</Label>
              <Input
                id="minOrderPkr"
                name="minOrderPkr"
                type="number"
                min={0}
                defaultValue="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maxDiscountPkr">Max Cap (PKR)</Label>
              <Input
                id="maxDiscountPkr"
                name="maxDiscountPkr"
                type="number"
                min={0}
                placeholder="Optional"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="usageLimit">Usage Limit</Label>
              <Input
                id="usageLimit"
                name="usageLimit"
                type="number"
                min={1}
                placeholder="Unlimited"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expiresAt">Expires On</Label>
              <Input id="expiresAt" name="expiresAt" type="date" />
            </div>
          </div>
          <Button type="submit" className="w-full">
            Create Discount
          </Button>
        </form>
      </div>
    </div>
  );
}
