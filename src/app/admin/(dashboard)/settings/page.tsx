import { inArray } from "drizzle-orm";
import { db } from "@/server/db";
import { users, type UserRole } from "@/server/db/schema";
import { requireAdminUser } from "@/server/auth/session";
import { ADMIN_ROLES, hasPermission, ROLE_LABELS } from "@/server/auth/rbac";
import { getBrandSettings } from "@/server/integrations/config.service";
import { getActiveStorageProviderStatus } from "@/server/integrations/storage";
import {
  adminCreateStaffAction,
  adminSaveStoreSettingsAction,
  adminUpdateUserRoleStatusAction,
} from "@/server/actions/admin.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const currentAdmin = await requireAdminUser("settings:manage");
  const canManageStaff = hasPermission(currentAdmin.role, "staff:manage");

  const [brand, staffUsers] = await Promise.all([
    getBrandSettings(),
    db
      .select()
      .from(users)
      .where(inArray(users.role, [...ADMIN_ROLES])),
  ]);

  const storageStatus = getActiveStorageProviderStatus();

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">
          Store Settings & Administrative Roles
        </h1>
        <p className="text-xs text-muted-foreground">
          Update centralized brand identity placeholders, announcement bar, and
          staff RBAC permissions.
        </p>
      </div>

      {/* Store Identity / Brand Overrides */}
      <form
        action={adminSaveStoreSettingsAction}
        className="rounded-[2px] border border-border bg-card p-6 space-y-5 max-w-3xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">
              Store Profile & Brand Identity
            </h2>
            <p className="text-xs text-muted-foreground">
              Overrides temporary defaults from{" "}
              <code className="font-mono">brand.config.ts</code> immediately
              across storefront and admin.
            </p>
          </div>
          <Badge variant="outline">
            Storage: {storageStatus.activeProvider.toUpperCase()}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Store Name</Label>
            <Input id="name" name="name" defaultValue={brand.name} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="legalName">Legal Entity Name</Label>
            <Input
              id="legalName"
              name="legalName"
              defaultValue={brand.legalName}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="tagline">Tagline</Label>
            <Input id="tagline" name="tagline" defaultValue={brand.tagline} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="logoUrl">Official Logo URL (Optional)</Label>
            <Input
              id="logoUrl"
              name="logoUrl"
              defaultValue={brand.logoUrl ?? ""}
              placeholder="/uploads/brand/logo.svg or https://..."
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="supportEmail">Support Email</Label>
            <Input
              id="supportEmail"
              name="supportEmail"
              defaultValue={brand.supportEmail}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="supportPhone">Support Phone</Label>
            <Input
              id="supportPhone"
              name="supportPhone"
              defaultValue={brand.supportPhone}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="whatsappNumber">WhatsApp Business Number</Label>
            <Input
              id="whatsappNumber"
              name="whatsappNumber"
              defaultValue={brand.whatsappNumber}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="address">Business Location</Label>
            <Input id="address" name="address" defaultValue={brand.address} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="announcementText">Top Announcement Bar Text</Label>
            <Input
              id="announcementText"
              name="announcementText"
              defaultValue={brand.announcementBar.text}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            name="announcementEnabled"
            defaultChecked={brand.announcementBar.enabled}
          />
          Show announcement bar across storefront
        </label>

        <Button type="submit">Save Store Settings</Button>
      </form>

      {/* Staff RBAC Management */}
      {canManageStaff && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 border-t border-border pt-8">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-sm font-semibold">
              Administrative Team & Roles (RBAC)
            </h2>
            <div className="divide-y divide-border rounded-[2px] border border-border bg-card">
              {staffUsers.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
                >
                  <div>
                    <p className="font-semibold">{member.fullName}</p>
                    <p className="text-muted-foreground">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{ROLE_LABELS[member.role]}</Badge>
                    {member.id !== currentAdmin.id && (
                      <form
                        action={async () => {
                          "use server";
                          await adminUpdateUserRoleStatusAction(
                            member.id,
                            member.role,
                            !member.isActive
                          );
                        }}
                      >
                        <Button type="submit" variant="ghost" size="sm">
                          {member.isActive ? "Disable" : "Re-enable"}
                        </Button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            action={async (fd) => {
              "use server";
              await adminCreateStaffAction(fd);
            }}
            className="lg:col-span-5 space-y-4 rounded-[2px] border border-border bg-card p-6 h-fit"
          >
            <h2 className="text-sm font-semibold">Add Staff Member</h2>
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full Name *</Label>
              <Input id="fullName" name="fullName" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staffEmail">Email *</Label>
              <Input id="staffEmail" name="email" type="email" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staffPassword">Initial Password *</Label>
              <Input
                id="staffPassword"
                name="password"
                type="password"
                minLength={8}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role">Role</Label>
              <Select id="role" name="role" defaultValue="operations_manager">
                {ADMIN_ROLES.map((r: UserRole) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit" className="w-full">
              Create Staff Account
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
