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
        <h2 className="font-serif text-2xl text-[#13100c]">Notifications</h2>
        {rows.some((r) => !r.isRead) && (
          <form action={markNotificationsReadAction}>
            <Button type="submit" variant="outline" size="sm">
              Mark All Read
            </Button>
          </form>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="border border-[#c5bcb0] bg-[#f2efe9] py-14 text-center text-xs text-[#6c6052]">
          No notifications yet. Order updates, bank verification notices, and
          courier tracking alerts appear here.
        </div>
      ) : (
        <div className="divide-y divide-[#c5bcb0] border border-[#c5bcb0] bg-[#f2efe9]">
          {rows.map((n) => (
            <div
              key={n.id}
              className={`p-5 text-xs ${n.isRead ? "bg-[#f2efe9]" : "bg-[#e7e2db]"}`}
            >
              <div className="flex items-start justify-between gap-4">
                <p className="font-semibold text-[#13100c]">{n.title}</p>
                <span className="shrink-0 text-[11px] text-[#6c6052]">
                  {formatDateTime(n.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-[#3e3327]">{n.message}</p>
              {n.linkHref && (
                <Link
                  href={n.linkHref}
                  className="mt-2 inline-block font-medium text-[#13100c] underline"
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
