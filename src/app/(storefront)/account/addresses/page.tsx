import { desc, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { db } from "@/server/db";
import { customerAddresses } from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import {
  deleteAddressAction,
  saveAddressAction,
} from "@/server/actions/account.actions";
import { formatPakistaniPhone, PAKISTAN_PROVINCES } from "@/lib/pakistan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AccountAddressesPage() {
  const user = await requireUser("/login");
  const addresses = await db
    .select()
    .from(customerAddresses)
    .where(eq(customerAddresses.userId, user.id))
    .orderBy(desc(customerAddresses.isDefault), desc(customerAddresses.createdAt));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          Saved Addresses (Pakistan)
        </h2>
        <p className="text-xs text-muted-foreground">
          Pre-fill delivery details at checkout with one click.
        </p>
      </div>

      {addresses.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="flex flex-col justify-between rounded-xl border border-border p-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">
                    {addr.label}
                  </span>
                  {addr.isDefault && <Badge variant="secondary">Default</Badge>}
                </div>
                <p className="font-medium">{addr.recipientName}</p>
                <p className="text-muted-foreground">
                  {addr.streetAddress}, {addr.area}
                </p>
                <p className="text-muted-foreground">
                  {addr.city}, {addr.province}
                </p>
                {addr.landmark && (
                  <p className="text-muted-foreground">
                    Landmark: {addr.landmark}
                  </p>
                )}
                <p className="pt-1 text-muted-foreground">
                  {formatPakistaniPhone(addr.phoneE164)}
                </p>
              </div>
              <form
                action={async () => {
                  "use server";
                  await deleteAddressAction(addr.id);
                }}
                className="mt-4 border-t border-border pt-3"
              >
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      <form
        action={async (fd) => {
          "use server";
          await saveAddressAction(fd);
        }}
        className="space-y-4 rounded-xl border border-border bg-surface-subtle p-6"
      >
        <h3 className="text-sm font-semibold">Add New Address</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="label">Label</Label>
            <Input
              id="label"
              name="label"
              defaultValue="Home"
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="recipientName">Recipient Name *</Label>
            <Input
              id="recipientName"
              name="recipientName"
              required
              defaultValue={user.fullName}
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Pakistani Mobile *</Label>
            <Input
              id="phone"
              name="phone"
              required
              defaultValue={user.phoneE164 ?? ""}
              placeholder="0300-1234567"
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="province">Province *</Label>
            <Select id="province" name="province" className="bg-background">
              {PAKISTAN_PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              name="city"
              required
              placeholder="e.g. Lahore / Karachi / Islamabad"
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="area">Area / Sector / Phase *</Label>
            <Input
              id="area"
              name="area"
              required
              placeholder="e.g. Gulberg III / Clifton"
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="streetAddress">House / Street Address *</Label>
            <Input
              id="streetAddress"
              name="streetAddress"
              required
              className="bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="landmark">Nearest Landmark</Label>
            <Input id="landmark" name="landmark" className="bg-background" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="postalCode">Postal Code</Label>
            <Input id="postalCode" name="postalCode" className="bg-background" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input type="checkbox" name="isDefault" className="h-4 w-4" />
          Set as default shipping address
        </label>
        <Button type="submit">Save Address</Button>
      </form>
    </div>
  );
}
