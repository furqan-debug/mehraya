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
    <div className="mx-auto max-w-[960px] px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface-subtle p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
          <div>
            <p className="font-mono text-xs text-muted-foreground">
              {order.orderNumber}
            </p>
            <h1 className="text-xl font-semibold tracking-tight">
              Thank you, {order.customerName}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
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
        <section className="rounded-xl border border-border p-5 space-y-3">
          <h2 className="text-sm font-semibold">Submitted Payment Proofs</h2>
          <div className="divide-y divide-border text-xs">
            {paymentProofs.map((proof) => (
              <div
                key={proof.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="font-medium">
                    TID: <span className="font-mono">{proof.transactionReference}</span>{" "}
                    · {proof.payerName}
                  </p>
                  {proof.reviewNote && (
                    <p className="mt-0.5 text-muted-foreground">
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
        <section className="rounded-xl border border-border p-5 space-y-3">
          <h2 className="text-sm font-semibold">Shipment Tracking</h2>
          {shipments.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-subtle p-4 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <Package className="h-4 w-4 text-foreground" />
                <div>
                  <p className="font-medium">{s.courierName}</p>
                  <p className="font-mono text-muted-foreground">
                    Tracking #: {s.trackingNumber}
                  </p>
                </div>
              </div>
              {s.trackingUrl && (
                <Button asChild variant="outline" size="sm">
                  <a href={s.trackingUrl} target="_blank" rel="noreferrer">
                    Track on Courier Site <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              )}
            </div>
          ))}
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-7 rounded-xl border border-border p-5 space-y-4">
          <h2 className="text-sm font-semibold">Items Ordered</h2>
          <ul className="divide-y divide-border text-xs">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between py-3 gap-4">
                <div>
                  <p className="font-medium text-foreground">
                    {item.productTitle}
                  </p>
                  <p className="text-muted-foreground">
                    {item.variantTitle} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-medium tabular-nums">
                  {formatPKR(item.lineTotalPaisas)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-1.5 border-t border-border pt-4 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPKR(order.subtotalPaisas)}</span>
            </div>
            {order.discountPaisas > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({order.discountCode})</span>
                <span className="tabular-nums">
                  -{formatPKR(order.discountPaisas)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping ({order.shippingMethodName})</span>
              <span className="tabular-nums">
                {order.shippingPaisas === 0
                  ? "Free"
                  : formatPKR(order.shippingPaisas)}
              </span>
            </div>
            {order.codFeePaisas > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>COD Fee</span>
                <span className="tabular-nums">{formatPKR(order.codFeePaisas)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2.5 text-sm font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatPKR(order.totalPaisas)}</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 space-y-6">
          <div className="rounded-xl border border-border p-5 text-xs space-y-1.5">
            <h2 className="text-sm font-semibold mb-2">Delivery Address</h2>
            <p className="font-medium">{order.shippingAddress.recipientName}</p>
            <p className="text-muted-foreground">
              {order.shippingAddress.streetAddress}, {order.shippingAddress.area}
            </p>
            <p className="text-muted-foreground">
              {order.shippingAddress.city}, {order.shippingAddress.province}
            </p>
            {order.shippingAddress.landmark && (
              <p className="text-muted-foreground">
                Landmark: {order.shippingAddress.landmark}
              </p>
            )}
            <p className="pt-1 text-muted-foreground">
              Phone: {formatPakistaniPhone(order.shippingAddress.phoneE164)}
            </p>
          </div>

          <div className="rounded-xl border border-border p-5 space-y-3">
            <h2 className="text-sm font-semibold">Order Timeline</h2>
            <ol className="space-y-3 text-xs">
              {history.map((h) => (
                <li key={h.id} className="border-l-2 border-border pl-3">
                  <p className="font-medium capitalize">
                    {h.toStatus.replaceAll("_", " ")}
                  </p>
                  {h.note && (
                    <p className="text-muted-foreground">{h.note}</p>
                  )}
                  <p className="text-[11px] text-muted-foreground">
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
          <Link href="/products">Continue Shopping</Link>
        </Button>
      </div>
    </div>
  );
}
