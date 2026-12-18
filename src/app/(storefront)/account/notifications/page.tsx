import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { customerNotifications } from "@/server/db/schema";
import { requireUser } from "@/server/auth/session";
import { markNotificationsReadAction } from "@/server/actions/account.actions";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AccountNotificationsPage() {
  const user = await requireUser("/login");
  const rows = await db
    .select()
    .from(customerNotifications)
    .where(eq(customerNotifications.userId, user.id))
    .orderBy(desc(customerNotifications.createdAt))
    .limit(50);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Notifications</h2>
        {rows.some((r) => !r.isRead) && (
          <form action={markNotificationsReadAction}>
            <Button type="submit" variant="outline" size="sm">
              Mark all read
            </Button>
          </form>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-14 text-center text-xs text-muted-foreground">
          No notifications yet. Order updates, payment confirmations, and
          courier tracking alerts appear here.
        </div>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border">
          {rows.map((n) => (
            <div
              key={n.id}
              className={`p-4 text-xs ${n.isRead ? "bg-background" : "bg-surface-subtle"}`}
            >
              <div className="flex items-start justify-between gap-4">
                <p className="font-semibold text-foreground">{n.title}</p>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {formatDateTime(n.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-muted-foreground">{n.message}</p>
              {n.linkHref && (
                <Link
                  href={n.linkHref}
                  className="mt-2 inline-block font-medium text-foreground underline"
                >
                  View order →
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
