import { asc } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { db } from "@/server/db";
import { bankAccounts } from "@/server/db/schema";
import { requireAdminUser } from "@/server/auth/session";
import { getCodPolicy } from "@/server/integrations/config.service";
import { listOnlinePaymentGatewayStatuses } from "@/server/integrations/payments";
import {
  adminAddBankAccountAction,
  adminDeleteBankAccountAction,
  adminSaveCodPolicyAction,
  adminSaveIntegrationConfigAction,
} from "@/server/actions/admin.actions";
import { paisasToPkr } from "@/lib/pakistan";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  await requireAdminUser("payments:configure");
  const [codPolicy, banks, gateways] = await Promise.all([
    getCodPolicy(),
    db.select().from(bankAccounts).orderBy(asc(bankAccounts.sortOrder)),
    listOnlinePaymentGatewayStatuses(),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Payments, COD & Bank Transfer
        </h1>
        <p className="text-xs text-muted-foreground">
          Configure Cash on Delivery limits, Pakistani bank/Raast accounts, and
          encrypted online payment gateway keys.
        </p>
      </div>

      {/* COD Policy */}
      <section className="rounded-xl border border-border bg-background p-6 max-w-2xl space-y-4">
        <h2 className="text-sm font-semibold">Cash on Delivery (COD) Rules</h2>
        <form action={adminSaveCodPolicyAction} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="feePkr">COD Handling Fee (PKR)</Label>
              <Input
                id="feePkr"
                name="feePkr"
                type="number"
                min={0}
                defaultValue={paisasToPkr(codPolicy.feePaisas)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maxOrderPkr">Max COD Order Cap (PKR)</Label>
              <Input
                id="maxOrderPkr"
                name="maxOrderPkr"
                type="number"
                min={0}
                defaultValue={
                  codPolicy.maxOrderPaisas
                    ? paisasToPkr(codPolicy.maxOrderPaisas)
                    : ""
                }
                placeholder="No cap"
              />
            </div>
          </div>
          <div className="space-y-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="enabled"
                defaultChecked={codPolicy.enabled}
              />
              Enable Cash on Delivery at checkout
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="requirePhoneConfirmation"
                defaultChecked={codPolicy.requirePhoneConfirmation}
              />
              Place COD orders in Pending Confirmation state before dispatch
            </label>
          </div>
          <Button type="submit" size="sm">
            Save COD Policy
          </Button>
        </form>
      </section>

      {/* Bank Transfer Accounts */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-semibold">
            Bank Transfer / Raast Accounts
          </h2>
          {banks.map((b) => (
            <div
              key={b.id}
              className="flex items-start justify-between rounded-xl border border-border bg-background p-4 text-xs"
            >
              <div className="space-y-1">
                <p className="font-semibold text-foreground">{b.bankName}</p>
                <p className="text-muted-foreground">Title: {b.accountTitle}</p>
                <p className="font-mono text-muted-foreground">
                  Acc: {b.accountNumber} · IBAN: {b.iban}
                </p>
                {b.raastId && (
                  <p className="font-mono text-muted-foreground">
                    Raast ID: {b.raastId}
                  </p>
                )}
              </div>
              <form
                action={async () => {
                  "use server";
                  await adminDeleteBankAccountAction(b.id);
                }}
              >
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </form>
            </div>
          ))}
        </div>

        <form
          action={adminAddBankAccountAction}
          className="lg:col-span-5 space-y-3 rounded-xl border border-border bg-background p-5 h-fit"
        >
          <h2 className="text-sm font-semibold">Add Bank / Raast Account</h2>
          <div className="space-y-1">
            <Label>Bank Name *</Label>
            <Input name="bankName" required placeholder="e.g. Meezan Bank" />
          </div>
          <div className="space-y-1">
            <Label>Account Title *</Label>
            <Input name="accountTitle" required />
          </div>
          <div className="space-y-1">
            <Label>Account Number *</Label>
            <Input name="accountNumber" required className="font-mono text-xs" />
          </div>
          <div className="space-y-1">
            <Label>IBAN *</Label>
            <Input
              name="iban"
              required
              placeholder="PK36MEZN..."
              className="font-mono text-xs uppercase"
            />
          </div>
          <div className="space-y-1">
            <Label>Raast ID (Optional)</Label>
            <Input name="raastId" placeholder="03001234567" className="font-mono text-xs" />
          </div>
          <Button type="submit" size="sm" className="w-full">
            Add Bank Account
          </Button>
        </form>
      </section>

      {/* Online Payment Gateways */}
      <section className="space-y-4 border-t border-border pt-8">
        <div>
          <h2 className="text-base font-semibold">
            Online Payment Gateways (Pakistan)
          </h2>
          <p className="text-xs text-muted-foreground">
            Gateways remain hidden from customer checkout until real merchant
            credentials are provided and enabled. Secrets are AES-256-GCM
            encrypted at rest.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {gateways.map((gw) => (
            <form
              key={gw.code}
              action={async (fd) => {
                "use server";
                const newSecrets: Record<string, string> =
                  gw.code === "safepay"
                    ? {
                        apiKey: String(fd.get("apiKey") || ""),
                        secretKey: String(fd.get("secretKey") || ""),
                        webhookSecret: String(fd.get("webhookSecret") || ""),
                      }
                    : {
                        merchantId: String(fd.get("merchantId") || ""),
                        securedKey: String(fd.get("securedKey") || ""),
                      };

                await adminSaveIntegrationConfigAction({
                  providerType: "payment",
                  providerKey: gw.code,
                  isEnabled: fd.get("isEnabled") === "on",
                  publicConfig: {
                    environment: String(fd.get("environment") || "sandbox"),
                  },
                  newSecrets,
                });
              }}
              className="rounded-xl border border-border bg-background p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{gw.displayName}</h3>
                <Badge variant={gw.isEnabled ? "success" : "secondary"}>
                  {gw.isEnabled ? "Enabled" : "Unconfigured"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{gw.description}</p>

              <div className="space-y-1">
                <Label>Environment</Label>
                <Select name="environment" defaultValue={gw.environment}>
                  <option value="sandbox">Sandbox / UAT</option>
                  <option value="production">Production (Live)</option>
                </Select>
              </div>

              {gw.code === "safepay" ? (
                <>
                  <div className="space-y-1">
                    <Label>API Key (Client Key)</Label>
                    <Input name="apiKey" type="password" className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label>Secret Key</Label>
                    <Input name="secretKey" type="password" className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label>Webhook Secret (HMAC-SHA512)</Label>
                    <Input
                      name="webhookSecret"
                      type="password"
                      className="h-9 text-xs"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <Label>Merchant ID</Label>
                    <Input name="merchantId" type="password" className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label>Secured Key</Label>
                    <Input name="securedKey" type="password" className="h-9 text-xs" />
                  </div>
                </>
              )}

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  name="isEnabled"
                  defaultChecked={gw.isEnabled}
                />
                Enable {gw.displayName} on storefront checkout
              </label>

              <Button type="submit" variant="outline" size="sm" className="w-full">
                Save {gw.displayName} Configuration
              </Button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
