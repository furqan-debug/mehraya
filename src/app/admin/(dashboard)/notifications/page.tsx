import { desc } from "drizzle-orm";
import { db } from "@/server/db";
import { notificationLogs } from "@/server/db/schema";
import { requireAdminUser } from "@/server/auth/session";
import { listNotificationProviderStatuses } from "@/server/integrations/notifications";
import { adminSaveIntegrationConfigAction } from "@/server/actions/admin.actions";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  await requireAdminUser("notifications:configure");
  const [statuses, logs] = await Promise.all([
    listNotificationProviderStatuses(),
    db
      .select()
      .from(notificationLogs)
      .orderBy(desc(notificationLogs.createdAt))
      .limit(40),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">
          WhatsApp & SMS Order Notifications
        </h1>
        <p className="text-xs text-muted-foreground">
          Configure Meta WhatsApp Business Cloud API and Pakistani SMS gateway
          credentials. All delivery attempts are logged transparently below.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form
          action={async (fd) => {
            "use server";
            await adminSaveIntegrationConfigAction({
              providerType: "notification",
              providerKey: "whatsapp",
              isEnabled: fd.get("isEnabled") === "on",
              publicConfig: {},
              newSecrets: {
                accessToken: String(fd.get("accessToken") || ""),
                phoneNumberId: String(fd.get("phoneNumberId") || ""),
              },
            });
          }}
          className="rounded-[2px] border border-border bg-card p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">WhatsApp Cloud API (Meta)</h2>
            <Badge variant={statuses.whatsapp.isEnabled ? "success" : "secondary"}>
              {statuses.whatsapp.isEnabled ? "Active" : "Unconfigured"}
            </Badge>
          </div>
          <div className="space-y-1">
            <Label>Permanent Access Token</Label>
            <Input name="accessToken" type="password" className="h-9 text-xs" />
          </div>
          <div className="space-y-1">
            <Label>Phone Number ID</Label>
            <Input name="phoneNumberId" type="password" className="h-9 text-xs" />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              name="isEnabled"
              defaultChecked={statuses.whatsapp.isEnabled}
            />
            Dispatch live WhatsApp order notifications
          </label>
          <Button type="submit" variant="outline" size="sm">
            Save WhatsApp Config
          </Button>
        </form>

        <form
          action={async (fd) => {
            "use server";
            await adminSaveIntegrationConfigAction({
              providerType: "notification",
              providerKey: "sms",
              isEnabled: fd.get("isEnabled") === "on",
              publicConfig: {
                senderId: String(fd.get("senderId") || "STORE"),
              },
              newSecrets: {
                apiUrl: String(fd.get("apiUrl") || ""),
                apiKey: String(fd.get("apiKey") || ""),
              },
            });
          }}
          className="rounded-[2px] border border-border bg-card p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">SMS Gateway (REST)</h2>
            <Badge variant={statuses.sms.isEnabled ? "success" : "secondary"}>
              {statuses.sms.isEnabled ? "Active" : "Unconfigured"}
            </Badge>
          </div>
          <div className="space-y-1">
            <Label>Mask / Sender ID</Label>
            <Input
              name="senderId"
              defaultValue={statuses.sms.senderId}
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label>Gateway API Endpoint URL</Label>
            <Input
              name="apiUrl"
              type="url"
              placeholder="https://..."
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label>API Key / Bearer Token</Label>
            <Input name="apiKey" type="password" className="h-9 text-xs" />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              name="isEnabled"
              defaultChecked={statuses.sms.isEnabled}
            />
            Dispatch live SMS notifications
          </label>
          <Button type="submit" variant="outline" size="sm">
            Save SMS Config
          </Button>
        </form>
      </div>

      <div className="rounded-[2px] border border-border bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold">Notification Delivery Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="pb-2 font-medium">Channel</th>
                <th className="pb-2 font-medium">Recipient</th>
                <th className="pb-2 font-medium">Event</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Detail</th>
                <th className="pb-2 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No notifications dispatched yet.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 uppercase font-mono text-[11px]">
                      {l.channel}
                    </td>
                    <td className="py-2.5 font-mono">{l.recipient}</td>
                    <td className="py-2.5">{l.eventType}</td>
                    <td className="py-2.5">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="py-2.5 max-w-xs truncate text-muted-foreground">
                      {l.providerResponse}
                    </td>
                    <td className="py-2.5 text-muted-foreground">
                      {formatDateTime(l.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
