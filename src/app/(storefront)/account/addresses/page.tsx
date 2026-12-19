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
        <h2 className="font-serif text-2xl text-[#13100c]">
          Address Book (Pakistan)
        </h2>
        <p className="mt-1 text-xs text-[#6c6052]">
          Pre-fill delivery destinations at checkout with one click.
        </p>
      </div>

      {addresses.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="flex flex-col justify-between border border-[#c5bcb0] bg-[#f2efe9] p-5 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase tracking-[0.12em] text-[#13100c]">
                    {addr.label}
                  </span>
                  {addr.isDefault && <Badge variant="secondary">Default</Badge>}
                </div>
                <p className="font-medium pt-1">{addr.recipientName}</p>
                <p className="text-[#6c6052]">
                  {addr.streetAddress}, {addr.area}
                </p>
                <p className="text-[#6c6052]">
                  {addr.city}, {addr.province}
                </p>
                {addr.landmark && (
                  <p className="text-[#6c6052]">Landmark: {addr.landmark}</p>
                )}
                <p className="pt-1 text-[#6c6052]">
                  {formatPakistaniPhone(addr.phoneE164)}
                </p>
              </div>
              <form
                action={async () => {
                  "use server";
                  await deleteAddressAction(addr.id);
                }}
                className="mt-4 border-t border-[#c5bcb0] pt-3"
              >
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-[#6c6052] hover:text-destructive cursor-pointer"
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
        className="space-y-4 border border-[#c5bcb0] bg-[#f2efe9] p-6"
      >
        <h3 className="font-serif text-lg text-[#13100c]">
          Add Delivery Destination
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="label">Label</Label>
            <Input id="label" name="label" defaultValue="Residence" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="recipientName">Recipient Name *</Label>
            <Input
              id="recipientName"
              name="recipientName"
              required
              defaultValue={user.fullName}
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
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="province">Province *</Label>
            <Select id="province" name="province">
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
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="area">Area / Sector / Phase *</Label>
            <Input
              id="area"
              name="area"
              required
              placeholder="e.g. Gulberg III / Clifton"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="streetAddress">House / Street Address *</Label>
            <Input id="streetAddress" name="streetAddress" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="landmark">Nearest Landmark</Label>
            <Input id="landmark" name="landmark" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="postalCode">Postal Code</Label>
            <Input id="postalCode" name="postalCode" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-[#3e3327] cursor-pointer">
          <input
            type="checkbox"
            name="isDefault"
            className="h-4 w-4 accent-[#13100c]"
          />
          Set as default delivery destination
        </label>
        <Button type="submit">Save Destination</Button>
      </form>
    </div>
  );
}
