import Link from "next/link";
import { requireAdminUser } from "@/server/auth/session";
import { adminListOrders } from "@/server/services/order-admin.service";
import { formatPKR, formatPakistaniPhone } from "@/lib/pakistan";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminUser("orders:view");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const status = typeof sp.status === "string" ? sp.status : "all";
  const paymentMethod =
    typeof sp.paymentMethod === "string" ? sp.paymentMethod : "all";

  const rows = await adminListOrders({ q, status, paymentMethod });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">Orders</h1>
        <p className="text-xs text-muted-foreground">
          Process COD confirmations, verify bank transfers, dispatch couriers,
          and manage refunds.
        </p>
      </div>

      <form method="GET" className="flex flex-wrap items-center gap-2">
        <Input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Order #, customer name, +92 phone..."
          className="h-9 w-64 bg-background text-xs"
        />
        <Select
          name="status"
          defaultValue={status}
          className="h-9 w-48 bg-background text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="pending_confirmation">Pending Confirmation</option>
          <option value="awaiting_payment">Awaiting Payment</option>
          <option value="awaiting_payment_verification">
            Pending Bank Verification
          </option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </Select>
        <Select
          name="paymentMethod"
          defaultValue={paymentMethod}
          className="h-9 w-40 bg-background text-xs"
        >
          <option value="all">All Payments</option>
          <option value="cod">COD</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="safepay">Safepay</option>
          <option value="payfast">PayFast</option>
        </Select>
        <Button type="submit" variant="outline" size="sm">
          Filter
        </Button>
      </form>

      <div className="overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-muted-foreground">
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">City</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Order Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                rows.map((o) => (
                  <tr key={o.id} className="hover:bg-surface-subtle/60">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-mono font-semibold hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTime(o.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{o.customerName}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatPakistaniPhone(o.customerPhoneE164)}
                      </p>
                    </td>
                    <td className="px-4 py-3">{o.shippingAddress.city}</td>
                    <td className="px-4 py-3 space-y-1">
                      <p className="uppercase text-[11px] font-medium">
                        {o.paymentMethod.replace("_", " ")}
                      </p>
                      <StatusBadge status={o.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatPKR(o.totalPaisas)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/orders/${o.id}`}>Manage</Link>
                      </Button>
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
