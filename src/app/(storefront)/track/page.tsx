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
    <div className="mx-auto max-w-[780px] px-4 py-14 sm:px-6">
      <div className="text-center space-y-2.5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#aba093] bg-[#f2efe9]">
          <PackageSearch className="h-5 w-5 stroke-[1.5] text-[#3e3327]" />
        </div>
        <p className="luxury-eyebrow text-[#6c6052]">Client Concierge</p>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">
          Track Your Order
        </h1>
        <p className="text-xs text-[#6c6052]">
          Enter your Order Number and the Pakistani mobile number provided at
          checkout.
        </p>
      </div>

      <form
        method="GET"
        action="/track"
        className="mt-9 grid grid-cols-1 gap-4 border border-[#c5bcb0] bg-[#f2efe9] p-6 sm:grid-cols-12"
      >
        <div className="space-y-1.5 sm:col-span-5">
          <Label htmlFor="order">Order Number</Label>
          <Input
            id="order"
            name="order"
            required
            defaultValue={orderNumber}
            placeholder="ORD-20261219-1234"
            className="font-mono uppercase"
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
          />
        </div>
        <div className="flex items-end sm:col-span-2">
          <Button type="submit" className="w-full">
            Locate
          </Button>
        </div>
      </form>

      {orderNumber && phone && !result && (
        <div className="mt-6 border border-[#8a5a19]/30 bg-[#f2eadc] p-4 text-center text-xs text-[#6e4611]">
          No matching order found. Please verify your Order Number and mobile
          number.
        </div>
      )}

      {result && (
        <div className="mt-8 space-y-6 border border-[#c5bcb0] bg-[#f2efe9] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c5bcb0] pb-4">
            <div>
              <p className="font-mono text-xs text-[#6c6052]">
                {result.order.orderNumber}
              </p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums">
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
              <h2 className="luxury-eyebrow text-[#6c6052]">
                Courier Tracking
              </h2>
              {result.shipments.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between border border-[#c5bcb0] bg-[#e7e2db] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-medium">{s.courierName}</p>
                    <p className="font-mono text-[#6c6052]">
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
            <h2 className="luxury-eyebrow text-[#6c6052]">Status Timeline</h2>
            <ol className="space-y-3 text-xs">
              {result.history.map((h) => (
                <li key={h.id} className="border-l border-[#aba093] pl-3">
                  <p className="font-medium capitalize">
                    {h.toStatus.replaceAll("_", " ")}
                  </p>
                  {h.note && <p className="text-[#6c6052]">{h.note}</p>}
                  <p className="text-[11px] text-[#6c6052]">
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
