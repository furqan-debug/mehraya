import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireAdminUser } from "@/server/auth/session";
import { adminGetOrderDetail } from "@/server/services/order-admin.service";
import { listCourierStatuses } from "@/server/integrations/couriers";
import {
  adminCancelOrderAction,
  adminCreateShipmentAction,
  adminRefundOrderAction,
  adminReviewProofAction,
  adminUpdateOrderStatusAction,
} from "@/server/actions/admin.actions";
import { formatPKR, formatPakistaniPhone, paisasToPkr } from "@/lib/pakistan";
import { formatDateTime } from "@/lib/utils";
import type { CourierCode, OrderStatus } from "@/server/db/schema";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminUser("orders:view");
  const { id } = await params;
  const [detail, couriers] = await Promise.all([
    adminGetOrderDetail(Number(id)),
    listCourierStatuses(),
  ]);

  if (!detail) notFound();
  const { order, items, history, shipments, paymentProofs, refunds } = detail;

  const totalRefunded = refunds.reduce((s, r) => s + r.amountPaisas, 0);
  const remainingRefundable = Math.max(0, order.totalPaisas - totalRefunded);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/orders"
            className="text-xs text-muted-foreground hover:underline"
          >
            ← All Orders
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-semibold tracking-tight">
              {order.orderNumber}
            </h1>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} />
            <StatusBadge status={order.fulfillmentStatus} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Placed {formatDateTime(order.createdAt)} · Method:{" "}
            {order.paymentMethod.replace("_", " ").toUpperCase()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Main */}
        <div className="lg:col-span-8 space-y-6">
          {/* Items */}
          <div className="rounded-xl border border-border bg-background p-5 space-y-4">
            <h2 className="text-sm font-semibold">Order Items</h2>
            <div className="divide-y divide-border text-xs">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-3 gap-4"
                >
                  <div>
                    <p className="font-medium">{item.productTitle}</p>
                    <p className="text-muted-foreground">
                      {item.variantTitle} · SKU:{" "}
                      <span className="font-mono">{item.sku}</span> · Qty{" "}
                      {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums">
                    {formatPKR(item.lineTotalPaisas)}
                  </span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t border-border pt-4 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatPKR(order.subtotalPaisas)}
                </span>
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
                  {formatPKR(order.shippingPaisas)}
                </span>
              </div>
              {order.codFeePaisas > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>COD Fee</span>
                  <span className="tabular-nums">
                    {formatPKR(order.codFeePaisas)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2 text-sm font-semibold">
                <span>Order Total</span>
                <span className="tabular-nums">
                  {formatPKR(order.totalPaisas)}
                </span>
              </div>
            </div>
          </div>

          {/* Bank Transfer Proofs */}
          {paymentProofs.length > 0 && (
            <div className="rounded-xl border border-border bg-background p-5 space-y-4">
              <h2 className="text-sm font-semibold">
                Bank Transfer / Raast Proofs
              </h2>
              {paymentProofs.map((proof) => (
                <div
                  key={proof.id}
                  className="rounded-lg border border-border bg-surface-subtle p-4 text-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        TID:{" "}
                        <span className="font-mono">
                          {proof.transactionReference}
                        </span>{" "}
                        · {proof.payerName}
                      </p>
                      <p className="text-muted-foreground">
                        {proof.bankName || "Bank Account"} ·{" "}
                        {formatPKR(proof.amountPaisas)} ·{" "}
                        {formatDateTime(proof.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={proof.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 underline"
                      >
                        Open Receipt <ExternalLink className="h-3 w-3" />
                      </a>
                      <StatusBadge status={proof.status} />
                    </div>
                  </div>

                  {proof.status === "pending" && (
                    <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                      <form
                        action={async (fd) => {
                          "use server";
                          await adminReviewProofAction({
                            proofId: proof.id,
                            decision: "verified",
                            reviewNote: String(fd.get("note") || ""),
                          });
                        }}
                        className="flex flex-1 gap-2"
                      >
                        <Input
                          name="note"
                          placeholder="Verification note (optional)"
                          className="h-8 bg-background text-xs"
                        />
                        <Button type="submit" size="sm">
                          Verify Payment
                        </Button>
                      </form>
                      <form
                        action={async () => {
                          "use server";
                          await adminReviewProofAction({
                            proofId: proof.id,
                            decision: "rejected",
                            reviewNote: "Transfer not matched on bank statement",
                          });
                        }}
                      >
                        <Button type="submit" variant="destructive" size="sm">
                          Reject
                        </Button>
                      </form>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Fulfillment & Courier Dispatch */}
          <div className="rounded-xl border border-border bg-background p-5 space-y-4">
            <h2 className="text-sm font-semibold">Fulfillment & Courier</h2>
            {shipments.length > 0 && (
              <div className="space-y-2">
                {shipments.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-md border border-border bg-surface-subtle p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{s.courierName}</p>
                      <p className="font-mono text-muted-foreground">
                        CN#: {s.trackingNumber}
                      </p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                ))}
              </div>
            )}

            {order.status !== "cancelled" && order.status !== "refunded" && (
              <form
                action={async (fd) => {
                  "use server";
                  await adminCreateShipmentAction({
                    orderId: order.id,
                    courierCode: String(
                      fd.get("courierCode") || "manual"
                    ) as CourierCode,
                    manualCourierName: String(fd.get("manualCourierName") || ""),
                    manualTrackingNumber: String(
                      fd.get("manualTrackingNumber") || ""
                    ),
                    manualTrackingUrl: String(fd.get("manualTrackingUrl") || ""),
                  });
                }}
                className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface-subtle p-4 sm:grid-cols-2"
              >
                <div className="space-y-1">
                  <Label>Dispatch Method</Label>
                  <Select
                    name="courierCode"
                    defaultValue="manual"
                    className="h-9 bg-background text-xs"
                  >
                    <option value="manual">Manual Courier Dispatch</option>
                    {couriers.map((c) => (
                      <option
                        key={c.code}
                        value={c.code}
                        disabled={!c.isEnabled}
                      >
                        {c.displayName} API{" "}
                        {c.isEnabled ? "(Live)" : "(Unconfigured)"}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Courier Name (Manual)</Label>
                  <Input
                    name="manualCourierName"
                    placeholder="e.g. TCS / PostEx / Leopards"
                    className="h-9 bg-background text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Tracking / CN Number (Manual)</Label>
                  <Input
                    name="manualTrackingNumber"
                    placeholder="e.g. TCS-88442211"
                    className="h-9 bg-background font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Tracking URL (Optional)</Label>
                  <Input
                    name="manualTrackingUrl"
                    placeholder="https://..."
                    className="h-9 bg-background text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" size="sm">
                    Record Dispatch & Mark Shipped
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Refunds & Cancellation */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {order.status !== "cancelled" && (
              <form
                action={async (fd) => {
                  "use server";
                  await adminCancelOrderAction(
                    order.id,
                    String(fd.get("reason") || "Cancelled by admin")
                  );
                }}
                className="rounded-xl border border-border bg-background p-5 space-y-3"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider text-destructive">
                  Cancel Order (Restores Stock)
                </h3>
                <Input
                  name="reason"
                  required
                  placeholder="Cancellation reason..."
                  className="h-9 text-xs"
                />
                <Button type="submit" variant="destructive" size="sm">
                  Cancel Order & Restock
                </Button>
              </form>
            )}

            {remainingRefundable > 0 && (
              <form
                action={async (fd) => {
                  "use server";
                  await adminRefundOrderAction({
                    orderId: order.id,
                    amountPkr: Number(fd.get("amountPkr") || 0),
                    reason: String(fd.get("reason") || "Customer refund"),
                    method: String(fd.get("method") || "manual_bank_transfer"),
                    reference: String(fd.get("reference") || ""),
                  });
                }}
                className="rounded-xl border border-border bg-background p-5 space-y-3"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider">
                  Record Refund (Max {formatPKR(remainingRefundable)})
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    name="amountPkr"
                    type="number"
                    required
                    min={1}
                    max={paisasToPkr(remainingRefundable)}
                    defaultValue={paisasToPkr(remainingRefundable)}
                    className="h-9 text-xs tabular-nums"
                  />
                  <Input
                    name="reference"
                    placeholder="Bank ref / TID"
                    className="h-9 text-xs"
                  />
                </div>
                <Input
                  name="reason"
                  required
                  placeholder="Refund reason..."
                  className="h-9 text-xs"
                />
                <Button type="submit" variant="outline" size="sm">
                  Record Refund
                </Button>
              </form>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          {/* Update Status */}
          <form
            action={async (fd) => {
              "use server";
              await adminUpdateOrderStatusAction({
                orderId: order.id,
                nextStatus: String(fd.get("nextStatus")) as OrderStatus,
                note: String(fd.get("note") || ""),
              });
            }}
            className="rounded-xl border border-border bg-background p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold">Update Order Status</h2>
            <Select
              name="nextStatus"
              defaultValue={order.status}
              className="h-9 text-xs"
            >
              <option value="pending_confirmation">Pending Confirmation</option>
              <option value="awaiting_payment">Awaiting Payment</option>
              <option value="confirmed">Confirmed</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered (Marks COD Paid)</option>
            </Select>
            <Input
              name="note"
              placeholder="Status note for timeline..."
              className="h-9 text-xs"
            />
            <Button type="submit" size="sm" className="w-full">
              Update Status
            </Button>
          </form>

          {/* Customer & Shipping */}
          <div className="rounded-xl border border-border bg-background p-5 text-xs space-y-2">
            <h2 className="text-sm font-semibold">Customer & Address</h2>
            <p className="font-medium">{order.customerName}</p>
            <p className="text-muted-foreground">{order.customerEmail}</p>
            <p className="font-mono text-muted-foreground">
              {formatPakistaniPhone(order.customerPhoneE164)}
            </p>
            <div className="border-t border-border pt-2 text-muted-foreground space-y-0.5">
              <p>
                {order.shippingAddress.streetAddress},{" "}
                {order.shippingAddress.area}
              </p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.province}
              </p>
              {order.shippingAddress.landmark && (
                <p>Landmark: {order.shippingAddress.landmark}</p>
              )}
            </div>
            {order.customerNote && (
              <p className="rounded bg-surface-subtle p-2 text-muted-foreground">
                Note: {order.customerNote}
              </p>
            )}
          </div>

          {/* Timeline */}
          <div className="rounded-xl border border-border bg-background p-5 space-y-3">
            <h2 className="text-sm font-semibold">Timeline</h2>
            <ol className="space-y-3 text-xs">
              {history.map((h) => (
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
        </div>
      </div>
    </div>
  );
}
