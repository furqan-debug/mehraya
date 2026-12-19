import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireAdminUser } from "@/server/auth/session";
import { adminListPendingPaymentProofs } from "@/server/services/order-admin.service";
import { adminReviewProofAction } from "@/server/actions/admin.actions";
import { formatPKR, formatPakistaniPhone } from "@/lib/pakistan";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const dynamic = "force-dynamic";

export default async function AdminBankVerificationsPage() {
  await requireAdminUser("payments:verify");
  const proofs = await adminListPendingPaymentProofs();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">
          Bank Transfer / Raast Verification Queue
        </h1>
        <p className="text-xs text-muted-foreground">
          Inspect uploaded transfer screenshots and TIDs before confirming
          prepaid orders for dispatch.
        </p>
      </div>

      {proofs.length === 0 ? (
        <div className="rounded-[2px] border border-dashed border-border bg-card py-16 text-center text-xs text-muted-foreground">
          No bank transfer proofs submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {proofs.map((p) => (
            <div
              key={p.proofId}
              className="rounded-[2px] border border-border bg-card p-5 text-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/orders/${p.orderId}`}
                      className="font-mono text-sm font-semibold hover:underline"
                    >
                      {p.orderNumber}
                    </Link>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="text-muted-foreground">
                    Customer: {p.customerName} (
                    {formatPakistaniPhone(p.customerPhoneE164)}) · Sender:{" "}
                    {p.payerName}
                  </p>
                  <p>
                    TID:{" "}
                    <span className="font-mono font-semibold">
                      {p.transactionReference}
                    </span>{" "}
                    · Bank: {p.bankName || "Store Bank"} ·{" "}
                    {formatDateTime(p.createdAt)}
                  </p>
                </div>

                <div className="text-right space-y-2">
                  <p className="text-base font-semibold tabular-nums">
                    {formatPKR(p.amountPaisas)}
                  </p>
                  <a
                    href={p.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium underline"
                  >
                    Inspect Receipt <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {p.status === "pending" && (
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <form
                    action={async (fd) => {
                      "use server";
                      await adminReviewProofAction({
                        proofId: p.proofId,
                        decision: "verified",
                        reviewNote: String(fd.get("note") || ""),
                      });
                    }}
                    className="flex flex-1 gap-2"
                  >
                    <Input
                      name="note"
                      placeholder="Statement reference / verification note..."
                      className="h-8 text-xs"
                    />
                    <Button type="submit" size="sm">
                      Approve & Confirm Order
                    </Button>
                  </form>
                  <form
                    action={async () => {
                      "use server";
                      await adminReviewProofAction({
                        proofId: p.proofId,
                        decision: "rejected",
                        reviewNote: "Payment not reflected in bank statement",
                      });
                    }}
                  >
                    <Button type="submit" variant="destructive" size="sm">
                      Reject Proof
                    </Button>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
