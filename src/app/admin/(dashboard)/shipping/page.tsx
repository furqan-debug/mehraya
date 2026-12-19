import { asc } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { db } from "@/server/db";
import { shippingRates, shippingZones } from "@/server/db/schema";
import { requireAdminUser } from "@/server/auth/session";
import { listCourierStatuses } from "@/server/integrations/couriers";
import {
  adminCreateShippingZoneAction,
  adminDeleteShippingZoneAction,
  adminSaveIntegrationConfigAction,
} from "@/server/actions/admin.actions";
import { formatPKR } from "@/lib/pakistan";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

export default async function AdminShippingPage() {
  await requireAdminUser("shipping:configure");
  const [zones, rates, couriers] = await Promise.all([
    db
      .select()
      .from(shippingZones)
      .orderBy(asc(shippingZones.priority), asc(shippingZones.id)),
    db.select().from(shippingRates),
    listCourierStatuses(),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-3xl font-normal text-[#13100c]">
          Shipping Zones & Pakistani Couriers
        </h1>
        <p className="text-xs text-muted-foreground">
          Configure city/province PKR rate rules and real merchant API
          credentials for PostEx, Leopards, and TCS.
        </p>
      </div>

      {/* Shipping Zones */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-sm font-semibold">Active Shipping Zones</h2>
          {zones.map((z) => {
            const zRates = rates.filter((r) => r.zoneId === z.id);
            return (
              <div
                key={z.id}
                className="rounded-[2px] border border-border bg-card p-5 text-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">
                      {z.name}{" "}
                      {z.isDefault && (
                        <Badge variant="secondary" className="ml-1">
                          Default Fallback
                        </Badge>
                      )}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Priority: {z.priority}
                      {z.cities.length > 0 && ` · Cities: ${z.cities.join(", ")}`}
                      {z.provinces.length > 0 &&
                        ` · Provinces: ${z.provinces.join(", ")}`}
                    </p>
                  </div>
                  <form
                    action={async () => {
                      "use server";
                      await adminDeleteShippingZoneAction(z.id);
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
                {zRates.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-subtle px-3 py-2"
                  >
                    <span className="font-medium">
                      {r.name} ({r.estimatedDaysMin}–{r.estimatedDaysMax} days)
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      Base: {formatPKR(r.baseRatePaisas)} · +
                      {formatPKR(r.perKgSurchargePaisas)}/kg
                      {r.freeShippingThresholdPaisas
                        ? ` · Free >= ${formatPKR(r.freeShippingThresholdPaisas)}`
                        : ""}
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <form
          action={async (fd) => {
            "use server";
            await adminCreateShippingZoneAction(fd);
          }}
          className="lg:col-span-5 space-y-4 rounded-[2px] border border-border bg-card p-6 h-fit"
        >
          <h2 className="text-sm font-semibold">Add Shipping Zone & Rate</h2>
          <div className="space-y-1.5">
            <Label htmlFor="name">Zone Name *</Label>
            <Input
              id="name"
              name="name"
              required
              placeholder="e.g. Karachi Express"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cities">Cities (comma-separated)</Label>
            <Input id="cities" name="cities" placeholder="Karachi, Hyderabad" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="provinces">Provinces (comma-separated)</Label>
            <Input id="provinces" name="provinces" placeholder="Sindh" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rateName">Rate Display Name</Label>
            <Input
              id="rateName"
              name="rateName"
              defaultValue="Standard Courier Delivery"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="baseRatePkr">Base Rate (PKR)</Label>
              <Input
                id="baseRatePkr"
                name="baseRatePkr"
                type="number"
                defaultValue="250"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="freeThresholdPkr">Free Above (PKR)</Label>
              <Input
                id="freeThresholdPkr"
                name="freeThresholdPkr"
                type="number"
                defaultValue="5000"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="perKgPkr">Extra / kg (PKR)</Label>
              <Input
                id="perKgPkr"
                name="perKgPkr"
                type="number"
                defaultValue="120"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="priority">Priority (1 = Highest)</Label>
              <Input
                id="priority"
                name="priority"
                type="number"
                defaultValue="5"
              />
            </div>
          </div>
          <Button type="submit" className="w-full">
            Add Shipping Zone
          </Button>
        </form>
      </section>

      {/* Modular Courier Integrations */}
      <section className="space-y-4 border-t border-border pt-8">
        <div>
          <h2 className="text-base font-semibold">
            Courier API Integrations (Encrypted at Rest)
          </h2>
          <p className="text-xs text-muted-foreground">
            Live consignment booking requires real merchant credentials. Manual
            courier dispatch with tracking numbers is always available on every
            order.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {couriers.map((c) => (
            <form
              key={c.code}
              action={async (fd) => {
                "use server";
                const newSecrets: Record<string, string> = {};
                if (c.code === "postex") {
                  newSecrets.apiToken = String(fd.get("apiToken") || "");
                } else if (c.code === "leopards") {
                  newSecrets.apiKey = String(fd.get("apiKey") || "");
                  newSecrets.apiPassword = String(fd.get("apiPassword") || "");
                } else {
                  newSecrets.clientId = String(fd.get("clientId") || "");
                  newSecrets.username = String(fd.get("username") || "");
                  newSecrets.password = String(fd.get("password") || "");
                }
                await adminSaveIntegrationConfigAction({
                  providerType: "courier",
                  providerKey: c.code,
                  isEnabled: fd.get("isEnabled") === "on",
                  publicConfig: {},
                  newSecrets,
                });
              }}
              className="flex flex-col justify-between rounded-[2px] border border-border bg-card p-5 space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{c.displayName}</h3>
                  <Badge variant={c.isEnabled ? "success" : "secondary"}>
                    {c.isEnabled ? "Live" : "Unconfigured"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{c.description}</p>

                {c.code === "postex" && (
                  <div className="space-y-1">
                    <Label>PostEx API Token</Label>
                    <Input
                      name="apiToken"
                      type="password"
                      placeholder="Enter merchant token"
                      className="h-9 text-xs"
                    />
                  </div>
                )}

                {c.code === "leopards" && (
                  <>
                    <div className="space-y-1">
                      <Label>API Key</Label>
                      <Input
                        name="apiKey"
                        type="password"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>API Password</Label>
                      <Input
                        name="apiPassword"
                        type="password"
                        className="h-9 text-xs"
                      />
                    </div>
                  </>
                )}

                {c.code === "tcs" && (
                  <>
                    <div className="space-y-1">
                      <Label>Client ID</Label>
                      <Input
                        name="clientId"
                        type="password"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Username</Label>
                      <Input name="username" className="h-9 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label>Password</Label>
                      <Input
                        name="password"
                        type="password"
                        className="h-9 text-xs"
                      />
                    </div>
                  </>
                )}

                <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    name="isEnabled"
                    defaultChecked={c.isEnabled}
                  />
                  Enable live {c.displayName} API booking
                </label>
              </div>

              <Button type="submit" variant="outline" size="sm" className="w-full">
                Save Encrypted Credentials
              </Button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
