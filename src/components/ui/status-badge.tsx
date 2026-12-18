import { Badge } from "./badge";

const ORDER_STATUS_MAP: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "outline" | "success" | "warning" | "destructive" | "info";
  }
> = {
  pending_confirmation: { label: "Pending Confirmation", variant: "warning" },
  awaiting_payment: { label: "Awaiting Payment", variant: "warning" },
  awaiting_payment_verification: {
    label: "Pending Bank Verification",
    variant: "info",
  },
  confirmed: { label: "Confirmed", variant: "info" },
  processing: { label: "Processing", variant: "info" },
  shipped: { label: "Shipped", variant: "default" },
  delivered: { label: "Delivered", variant: "success" },
  cancelled: { label: "Cancelled", variant: "destructive" },
  refunded: { label: "Refunded", variant: "secondary" },
  unpaid: { label: "Unpaid", variant: "outline" },
  submitted_for_verification: { label: "Receipt Submitted", variant: "info" },
  paid: { label: "Paid", variant: "success" },
  failed: { label: "Failed", variant: "destructive" },
  partially_refunded: { label: "Partially Refunded", variant: "warning" },
  pending: { label: "Pending", variant: "warning" },
  verified: { label: "Verified", variant: "success" },
  rejected: { label: "Rejected", variant: "destructive" },
  active: { label: "Active", variant: "success" },
  draft: { label: "Draft", variant: "secondary" },
  archived: { label: "Archived", variant: "outline" },
  unfulfilled: { label: "Unfulfilled", variant: "outline" },
  fulfilled: { label: "Fulfilled", variant: "success" },
  sent: { label: "Sent", variant: "success" },
  skipped_unconfigured: { label: "Unconfigured", variant: "secondary" },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = ORDER_STATUS_MAP[status] ?? {
    label: status.replaceAll("_", " "),
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
