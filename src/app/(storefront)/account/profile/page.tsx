import { requireUser } from "@/server/auth/session";
import { updateProfileAction } from "@/server/actions/account.actions";
import { formatPakistaniPhone } from "@/lib/pakistan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

export default async function AccountProfilePage() {
  const user = await requireUser("/login");

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold tracking-tight">
        Profile & Security
      </h2>

      <form
        action={async (fd) => {
          "use server";
          await updateProfileAction(fd);
        }}
        className="max-w-lg space-y-5 rounded-xl border border-border p-6"
      >
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full Name</Label>
          <Input
            id="fullName"
            name="fullName"
            required
            defaultValue={user.fullName}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email Address</Label>
          <Input id="email" disabled value={user.email} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Pakistani Mobile Number</Label>
          <Input
            id="phone"
            name="phone"
            defaultValue={
              user.phoneE164 ? formatPakistaniPhone(user.phoneE164) : ""
            }
            placeholder="0300-1234567"
          />
        </div>

        <div className="border-t border-border pt-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Change Password (Optional)
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword">Current Password</Label>
            <Input
              id="currentPassword"
              name="currentPassword"
              type="password"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New Password (min 8 chars)</Label>
            <Input id="newPassword" name="newPassword" type="password" />
          </div>
        </div>

        <Button type="submit">Save Changes</Button>
      </form>
    </div>
  );
}
