import Link from "next/link";
import { ExternalLink, PackageSearch } from "lucide-react";
import { getOrderByNumberForCustomer } from "@/server/services/checkout.service";
import { formatPKR } from "@/lib/pakistan";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/ui/status-badge";

export const dynamic = "force-dynamic";

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const orderNumber = typeof sp.order === "string" ? sp.order.trim() : "";
  const phone = typeof sp.phone === "string" ? sp.phone.trim() : "";

  const result =
    orderNumber && phone
      ? await getOrderByNumberForCustomer({ orderNumber, phoneRaw: phone })
      : null;

  return (
    <div className="mx-auto max-w-[760px] px-4 py-12 sm:px-6">
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-muted">
          <PackageSearch className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Track Your Order
        </h1>
        <p className="text-xs text-muted-foreground">
          Enter your Order Number and the Pakistani mobile number used at
          checkout.
        </p>
      </div>

      <form
        method="GET"
        action="/track"
        className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-border bg-surface-subtle p-6 sm:grid-cols-12"
      >
        <div className="space-y-1.5 sm:col-span-5">
          <Label htmlFor="order">Order Number</Label>
          <Input
            id="order"
            name="order"
            required
            defaultValue={orderNumber}
            placeholder="ORD-20261218-1234"
            className="bg-background font-mono uppercase"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-5">
          <Label htmlFor="phone">Mobile Number</Label>
          <Input
            id="phone"
            name="phone"
            required
            defaultValue={phone}
            placeholder="0300-1234567"
            className="bg-background"
          />
        </div>
        <div className="flex items-end sm:col-span-2">
          <Button type="submit" className="w-full">
            Track
          </Button>
        </div>
      </form>

      {orderNumber && phone && !result && (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-center text-xs text-amber-800">
          No matching order found. Please verify your Order Number and mobile
          number.
        </div>
      )}

      {result && (
        <div className="mt-8 space-y-6 rounded-xl border border-border p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="font-mono text-xs text-muted-foreground">
                {result.order.orderNumber}
              </p>
              <p className="text-sm font-semibold tabular-nums">
                Total: {formatPKR(result.order.totalPaisas)}
              </p>
            </div>
            <div className="flex gap-2">
              <StatusBadge status={result.order.status} />
              <StatusBadge status={result.order.paymentStatus} />
            </div>
          </div>

          {result.shipments.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider">
                Courier Tracking
              </h2>
              {result.shipments.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-md bg-surface-subtle p-3 text-xs"
                >
                  <div>
                    <p className="font-medium">{s.courierName}</p>
                    <p className="font-mono text-muted-foreground">
                      CN#: {s.trackingNumber}
                    </p>
                  </div>
                  {s.trackingUrl && (
                    <a
                      href={s.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium underline"
                    >
                      Track Parcel <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider">
              Status History
            </h2>
            <ol className="space-y-3 text-xs">
              {result.history.map((h) => (
                <li key={h.id} className="border-l-2 border-border pl-3">
                  <p className="font-medium capitalize">
                    {h.toStatus.replaceAll("_", " ")}
                  </p>
                  {h.note && <p className="text-muted-foreground">{h.note}</p>}
                  <p className="text-[11px] text-muted-foreground">
                    {formatDateTime(h.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="pt-2">
            <Button asChild variant="outline" size="sm">
              <Link
                href={`/orders/${encodeURIComponent(result.order.orderNumber)}/confirmation?token=${encodeURIComponent(result.order.trackingToken)}`}
              >
                Open Full Order Details
              </Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
