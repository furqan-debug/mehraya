import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ExternalLink, Package } from "lucide-react";
import { getCurrentUser } from "@/server/auth/session";
import { getOrderByNumberForCustomer } from "@/server/services/checkout.service";
import { formatPKR, formatPakistaniPhone } from "@/lib/pakistan";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";
import { BankProofUploadForm } from "@/components/storefront/bank-proof-upload-form";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orderNumber } = await params;
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : undefined;
  const user = await getCurrentUser();

  const data = await getOrderByNumberForCustomer({
    orderNumber,
    trackingToken: token,
    userId: user?.id ?? null,
  });

  if (!data) notFound();
  const { order, items, history, shipments, paymentProofs, bankAccounts } = data;

  const needsBankProof =
    order.paymentMethod === "bank_transfer" &&
    order.paymentStatus !== "paid" &&
    order.status !== "cancelled";

  return (
    <div className="mx-auto max-w-[980px] px-4 py-12 sm:px-6 lg:px-10 space-y-8">
      <div className="flex flex-col gap-4 border border-[#c5bcb0] bg-[#f2efe9] p-7 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 stroke-[1.5] text-[#2f523a]" />
          <div>
            <p className="font-mono text-xs text-[#6c6052]">
              {order.orderNumber}
            </p>
            <h1 className="mt-0.5 font-serif text-2xl text-[#13100c]">
              Thank you, {order.customerName}
            </h1>
            <p className="mt-1 text-xs text-[#6c6052]">
              Placed on {formatDateTime(order.createdAt)} ·{" "}
              {formatPakistaniPhone(order.customerPhoneE164)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={order.status} />
          <StatusBadge status={order.paymentStatus} />
        </div>
      </div>

      {needsBankProof && (
        <BankProofUploadForm
          orderNumber={order.orderNumber}
          trackingToken={token}
          bankAccounts={bankAccounts}
        />
      )}

      {paymentProofs.length > 0 && (
        <section className="border border-[#c5bcb0] bg-[#f2efe9] p-6 space-y-3">
          <h2 className="font-serif text-lg text-[#13100c]">
            Submitted Transfer Proofs
          </h2>
          <div className="divide-y divide-[#c5bcb0] text-xs">
            {paymentProofs.map((proof) => (
              <div
                key={proof.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="font-medium">
                    TID:{" "}
                    <span className="font-mono">
                      {proof.transactionReference}
                    </span>{" "}
                    · {proof.payerName}
                  </p>
                  {proof.reviewNote && (
                    <p className="mt-0.5 text-[#6c6052]">
                      Note: {proof.reviewNote}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={proof.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline"
                  >
                    View Receipt <ExternalLink className="h-3 w-3" />
                  </a>
                  <StatusBadge status={proof.status} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {shipments.length > 0 && (
        <section className="border border-[#c5bcb0] bg-[#f2efe9] p-6 space-y-3">
          <h2 className="font-serif text-lg text-[#13100c]">
            Courier Dispatch & Tracking
          </h2>
          {shipments.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 border border-[#c5bcb0] bg-[#e7e2db] p-4 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <Package className="h-4 w-4 text-[#13100c]" />
                <div>
                  <p className="font-medium">{s.courierName}</p>
                  <p className="font-mono text-[#6c6052]">
                    CN#: {s.trackingNumber}
                  </p>
                </div>
              </div>
              {s.trackingUrl && (
                <Button asChild variant="outline" size="sm">
                  <a href={s.trackingUrl} target="_blank" rel="noreferrer">
                    Track Parcel <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              )}
            </div>
          ))}
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-7 border border-[#c5bcb0] bg-[#f2efe9] p-6 space-y-4">
          <h2 className="font-serif text-lg text-[#13100c]">Selected Pieces</h2>
          <ul className="divide-y divide-[#c5bcb0]/70 text-xs">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between py-3 gap-4">
                <div>
                  <p className="font-serif text-sm text-[#13100c]">
                    {item.productTitle}
                  </p>
                  <p className="text-[#6c6052]">
                    {item.variantTitle} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-medium tabular-nums">
                  {formatPKR(item.lineTotalPaisas)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-1.5 border-t border-[#c5bcb0] pt-4 text-xs">
            <div className="flex justify-between text-[#6c6052]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#13100c]">
                {formatPKR(order.subtotalPaisas)}
              </span>
            </div>
            {order.discountPaisas > 0 && (
              <div className="flex justify-between text-[#2f523a]">
                <span>Privilege ({order.discountCode})</span>
                <span className="tabular-nums">
                  -{formatPKR(order.discountPaisas)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#6c6052]">
              <span>Delivery ({order.shippingMethodName})</span>
              <span className="tabular-nums text-[#13100c]">
                {order.shippingPaisas === 0
                  ? "Complimentary"
                  : formatPKR(order.shippingPaisas)}
              </span>
            </div>
            {order.codFeePaisas > 0 && (
              <div className="flex justify-between text-[#6c6052]">
                <span>COD Fee</span>
                <span className="tabular-nums text-[#13100c]">
                  {formatPKR(order.codFeePaisas)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#c5bcb0] pt-2.5 text-sm font-semibold">
              <span>Total</span>
              <span className="tabular-nums">
                {formatPKR(order.totalPaisas)}
              </span>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 space-y-6">
          <div className="border border-[#c5bcb0] bg-[#f2efe9] p-6 text-xs space-y-1.5">
            <h2 className="font-serif text-lg text-[#13100c] mb-2">
              Delivery Destination
            </h2>
            <p className="font-medium">{order.shippingAddress.recipientName}</p>
            <p className="text-[#6c6052]">
              {order.shippingAddress.streetAddress},{" "}
              {order.shippingAddress.area}
            </p>
            <p className="text-[#6c6052]">
              {order.shippingAddress.city}, {order.shippingAddress.province}
            </p>
            {order.shippingAddress.landmark && (
              <p className="text-[#6c6052]">
                Landmark: {order.shippingAddress.landmark}
              </p>
            )}
            <p className="pt-1 text-[#6c6052]">
              Phone: {formatPakistaniPhone(order.shippingAddress.phoneE164)}
            </p>
          </div>

          <div className="border border-[#c5bcb0] bg-[#f2efe9] p-6 space-y-3">
            <h2 className="font-serif text-lg text-[#13100c]">
              Order Timeline
            </h2>
            <ol className="space-y-3 text-xs">
              {history.map((h) => (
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
        </div>
      </div>

      <div className="flex justify-center pt-4">
        <Button asChild variant="outline">
          <Link href="/products">Continue Exploring Mehraya</Link>
        </Button>
      </div>
    </div>
  );
}
