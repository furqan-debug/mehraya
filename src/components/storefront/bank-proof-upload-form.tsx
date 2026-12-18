"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2, Upload } from "lucide-react";
import { submitBankProofAction } from "@/server/actions/checkout.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function BankProofUploadForm({
  orderNumber,
  trackingToken,
  bankAccounts,
}: {
  orderNumber: string;
  trackingToken?: string;
  bankAccounts: Array<{
    id: number;
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    iban: string;
    raastId: string | null;
    instructions: string | null;
  }>;
}) {
  const router = useRouter();
  const [bankAccountId, setBankAccountId] = React.useState<string>(
    bankAccounts[0] ? String(bankAccounts[0].id) : ""
  );
  const [payerName, setPayerName] = React.useState("");
  const [transactionReference, setTransactionReference] = React.useState("");
  const [receiptUrl, setReceiptUrl] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "receipts");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setReceiptUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload file.");
    } finally {
      setUploading(false);
    }
  }

  function copyValue(key: string, val: string) {
    navigator.clipboard.writeText(val);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1500);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!receiptUrl) {
      setError("Please upload your transfer receipt screenshot or PDF first.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await submitBankProofAction({
        orderNumber,
        trackingToken,
        bankAccountId: bankAccountId ? Number(bankAccountId) : null,
        payerName,
        transactionReference,
        receiptUrl,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSuccess(true);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6 rounded-xl border border-border bg-surface-subtle p-6">
      <div>
        <h2 className="text-sm font-semibold">
          Bank Transfer / Raast Instructions
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Transfer the exact order total to any account below and submit your
          Transaction Reference (TID) and receipt screenshot for verification.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {bankAccounts.map((acc) => (
          <div
            key={acc.id}
            className="rounded-lg border border-border bg-background p-4 text-xs space-y-2"
          >
            <p className="font-semibold text-foreground">{acc.bankName}</p>
            <p className="text-muted-foreground">
              Title: <span className="text-foreground">{acc.accountTitle}</span>
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-foreground">
                IBAN: {acc.iban}
              </span>
              <button
                type="button"
                onClick={() => copyValue(`iban-${acc.id}`, acc.iban)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
                title="Copy IBAN"
              >
                {copiedId === `iban-${acc.id}` ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            {acc.raastId && (
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-foreground">
                  Raast ID: {acc.raastId}
                </span>
                <button
                  type="button"
                  onClick={() => copyValue(`raast-${acc.id}`, acc.raastId!)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Copy Raast ID"
                >
                  {copiedId === `raast-${acc.id}` ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {success ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
          Your transfer receipt has been submitted and is queued for manual
          verification. You will be notified once confirmed.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 border-t border-border pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider">
            Submit Payment Proof
          </h3>
          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {bankAccounts.length > 0 && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="bankAccountId">Destination Account</Label>
                <Select
                  id="bankAccountId"
                  value={bankAccountId}
                  onChange={(e) => setBankAccountId(e.target.value)}
                >
                  {bankAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bankName} — {acc.accountTitle}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="payerName">Sender Account Name *</Label>
              <Input
                id="payerName"
                required
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                placeholder="Name on sending bank account"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tid">Transaction Reference / TID *</Label>
              <Input
                id="tid"
                required
                value={transactionReference}
                onChange={(e) => setTransactionReference(e.target.value)}
                placeholder="e.g. IBFT-88291044"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="receipt">Transfer Receipt Screenshot / PDF *</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="receipt"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="bg-background"
                />
                {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
              </div>
              {receiptUrl && (
                <p className="text-[11px] text-emerald-700">
                  Receipt uploaded successfully ({receiptUrl}).
                </p>
              )}
            </div>
          </div>

          <Button type="submit" disabled={isPending || uploading || !receiptUrl}>
            <Upload className="h-4 w-4" />
            {isPending ? "Submitting..." : "Submit Proof for Verification"}
          </Button>
        </form>
      )}
    </div>
  );
}
