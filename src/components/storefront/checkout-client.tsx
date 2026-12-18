"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  CreditCard,
  Landmark,
  Loader2,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import type { HydratedCart } from "@/server/services/cart.service";
import type { CodPolicySettings } from "@/server/integrations/config.service";
import type { GatewayStatusInfo } from "@/server/integrations/payments";
import type { ShippingQuote } from "@/server/integrations/couriers";
import {
  formatPKR,
  getCitiesForProvince,
  PAKISTAN_PROVINCES,
} from "@/lib/pakistan";
import { placeOrderAction } from "@/server/actions/checkout.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface SavedAddress {
  id: number;
  label: string;
  recipientName: string;
  phoneE164: string;
  province: string;
  city: string;
  area: string;
  streetAddress: string;
  landmark: string | null;
  postalCode: string | null;
  isDefault: boolean;
}

export function CheckoutClient({
  cart,
  user,
  savedAddresses,
  codPolicy,
  bankTransferEnabled,
  onlineGateways,
}: {
  cart: HydratedCart;
  user: { fullName: string; email: string; phoneE164: string | null } | null;
  savedAddresses: SavedAddress[];
  codPolicy: CodPolicySettings;
  bankTransferEnabled: boolean;
  onlineGateways: GatewayStatusInfo[];
}) {
  const router = useRouter();
  const defaultAddr =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const [customerName, setCustomerName] = React.useState(
    defaultAddr?.recipientName ?? user?.fullName ?? ""
  );
  const [customerEmail, setCustomerEmail] = React.useState(user?.email ?? "");
  const [customerPhone, setCustomerPhone] = React.useState(
    defaultAddr?.phoneE164 ?? user?.phoneE164 ?? ""
  );
  const [province, setProvince] = React.useState(
    defaultAddr?.province ?? "Punjab"
  );
  const [city, setCity] = React.useState(defaultAddr?.city ?? "Lahore");
  const [area, setArea] = React.useState(defaultAddr?.area ?? "");
  const [streetAddress, setStreetAddress] = React.useState(
    defaultAddr?.streetAddress ?? ""
  );
  const [landmark, setLandmark] = React.useState(defaultAddr?.landmark ?? "");
  const [postalCode, setPostalCode] = React.useState(
    defaultAddr?.postalCode ?? ""
  );
  const [customerNote, setCustomerNote] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState<
    "cod" | "bank_transfer" | "safepay" | "payfast"
  >(codPolicy.enabled ? "cod" : "bank_transfer");

  const [shippingQuote, setShippingQuote] =
    React.useState<ShippingQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const cities = getCitiesForProvince(province);
  const netSubtotal = Math.max(0, cart.subtotalPaisas - cart.discountPaisas);

  React.useEffect(() => {
    let cancelled = false;
    setQuoteLoading(true);
    const qs = new URLSearchParams({
      city,
      province,
      subtotalPaisas: String(netSubtotal),
      totalWeightGrams: String(cart.totalWeightGrams),
    });
    fetch(`/api/shipping/quote?${qs.toString()}`)
      .then((r) => r.json())
      .then((data: ShippingQuote) => {
        if (!cancelled) setShippingQuote(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [city, province, netSubtotal, cart.totalWeightGrams]);

  function applySavedAddress(addr: SavedAddress) {
    setCustomerName(addr.recipientName);
    setCustomerPhone(addr.phoneE164);
    setProvince(addr.province);
    setCity(addr.city);
    setArea(addr.area);
    setStreetAddress(addr.streetAddress);
    setLandmark(addr.landmark ?? "");
    setPostalCode(addr.postalCode ?? "");
  }

  const shippingPaisas = cart.freeShippingByCoupon
    ? 0
    : (shippingQuote?.costPaisas ?? 0);
  const preCodTotal = netSubtotal + shippingPaisas;
  const codOverCap =
    codPolicy.maxOrderPaisas !== null && preCodTotal > codPolicy.maxOrderPaisas;
  const codFeePaisas = paymentMethod === "cod" ? codPolicy.feePaisas : 0;
  const grandTotal = preCodTotal + codFeePaisas;

  const enabledOnlineGateways = onlineGateways.filter(
    (g) => g.isEnabled && g.isConfigured
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await placeOrderAction({
        customerName,
        customerEmail,
        customerPhone,
        province,
        city,
        area,
        streetAddress,
        landmark: landmark || null,
        postalCode: postalCode || null,
        paymentMethod,
        customerNote: customerNote || null,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      if (res.redirectUrl.startsWith("http")) {
        window.location.href = res.redirectUrl;
      } else {
        router.push(res.redirectUrl);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12"
    >
      <div className="lg:col-span-7 space-y-8">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Saved Addresses */}
        {savedAddresses.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Saved Addresses</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {savedAddresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => applySavedAddress(addr)}
                  className="flex flex-col items-start rounded-lg border border-border bg-surface-subtle p-3.5 text-left text-xs transition-colors hover:border-foreground cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    <MapPin className="h-3.5 w-3.5" /> {addr.label}
                  </span>
                  <span className="mt-1 text-muted-foreground">
                    {addr.streetAddress}, {addr.area}, {addr.city}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Contact Info */}
        <section className="space-y-4 rounded-xl border border-border p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">1. Contact Information</h2>
            {!user && (
              <span className="text-xs text-muted-foreground">
                Guest checkout enabled
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="customerName">Full Name *</Label>
              <Input
                id="customerName"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Hamza Tariq"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customerEmail">Email Address *</Label>
              <Input
                id="customerEmail"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.pk"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customerPhone">Pakistani Mobile Number *</Label>
              <Input
                id="customerPhone"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0300-1234567 or +92 300 1234567"
              />
            </div>
          </div>
        </section>

        {/* Shipping Address (Pakistan) */}
        <section className="space-y-4 rounded-xl border border-border p-6">
          <h2 className="text-sm font-semibold">2. Delivery Address (Pakistan)</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="province">Province / Territory *</Label>
              <Select
                id="province"
                value={province}
                onChange={(e) => {
                  const nextProv = e.target.value;
                  setProvince(nextProv);
                  const nextCities = getCitiesForProvince(nextProv);
                  if (nextCities.length > 0) setCity(nextCities[0]);
                }}
              >
                {PAKISTAN_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="city">City *</Label>
              {cities.length > 0 ? (
                <Select
                  id="city"
                  value={cities.includes(city) ? city : cities[0]}
                  onChange={(e) => setCity(e.target.value)}
                >
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id="city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="area">Area / Sector / Phase *</Label>
              <Input
                id="area"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. DHA Phase 5 / Gulberg III / F-7/2"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="postalCode">Postal Code (Optional)</Label>
              <Input
                id="postalCode"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="e.g. 54000"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="streetAddress">House / Street / Apartment *</Label>
              <Input
                id="streetAddress"
                required
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="House 14-B, Street 9"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="landmark">Nearest Landmark (Helpful for Rider)</Label>
              <Input
                id="landmark"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Near Main Commercial Market / Mosque"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="customerNote">Delivery Instructions (Optional)</Label>
              <Textarea
                id="customerNote"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Call on arrival, leave with security gate, etc."
              />
            </div>
          </div>
        </section>

        {/* Payment Method */}
        <section className="space-y-4 rounded-xl border border-border p-6">
          <h2 className="text-sm font-semibold">3. Payment Method</h2>
          <div className="space-y-3">
            {codPolicy.enabled && (
              <label
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-colors",
                  paymentMethod === "cod"
                    ? "border-primary bg-surface-subtle"
                    : "border-border hover:bg-surface-subtle/50",
                  codOverCap && "opacity-55 cursor-not-allowed"
                )}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  disabled={codOverCap}
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1"
                />
                <div className="flex-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                      <Banknote className="h-4 w-4" /> Cash on Delivery (COD)
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {codPolicy.feePaisas > 0
                        ? `+${formatPKR(codPolicy.feePaisas)} fee`
                        : "No extra fee"}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    Pay in cash (PKR) when your parcel arrives at your doorstep.
                  </p>
                  {codOverCap && codPolicy.maxOrderPaisas && (
                    <p className="mt-1 text-destructive">
                      COD is limited to orders up to{" "}
                      {formatPKR(codPolicy.maxOrderPaisas)}. Use Bank Transfer
                      below.
                    </p>
                  )}
                </div>
              </label>
            )}

            {bankTransferEnabled && (
              <label
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-colors",
                  paymentMethod === "bank_transfer"
                    ? "border-primary bg-surface-subtle"
                    : "border-border hover:bg-surface-subtle/50"
                )}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="bank_transfer"
                  checked={paymentMethod === "bank_transfer"}
                  onChange={() => setPaymentMethod("bank_transfer")}
                  className="mt-1"
                />
                <div className="flex-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    <Landmark className="h-4 w-4" /> Bank Transfer / Raast
                    (Manual Verification)
                  </span>
                  <p className="mt-1 text-muted-foreground">
                    View our IBAN & Raast ID immediately after placing the order
                    and upload your transfer receipt screenshot + TID.
                  </p>
                </div>
              </label>
            )}

            {enabledOnlineGateways.map((gw) => (
              <label
                key={gw.code}
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-colors",
                  paymentMethod === gw.code
                    ? "border-primary bg-surface-subtle"
                    : "border-border hover:bg-surface-subtle/50"
                )}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={gw.code}
                  checked={paymentMethod === gw.code}
                  onChange={() => setPaymentMethod(gw.code)}
                  className="mt-1"
                />
                <div className="flex-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    <CreditCard className="h-4 w-4" /> {gw.displayName}
                  </span>
                  <p className="mt-1 text-muted-foreground">{gw.description}</p>
                </div>
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Summary Column */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-xl border border-border bg-surface-subtle p-6 space-y-5">
          <h2 className="text-sm font-semibold">Order Summary</h2>

          <ul className="divide-y divide-border text-xs">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-10 shrink-0 overflow-hidden rounded border border-border bg-background">
                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.productTitle}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      {item.productTitle}
                    </p>
                    <p className="text-muted-foreground">
                      {item.variantTitle} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-medium tabular-nums">
                  {formatPKR(item.lineTotalPaisas)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPKR(cart.subtotalPaisas)}</span>
            </div>
            {cart.discountPaisas > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({cart.discountCode})</span>
                <span className="tabular-nums">
                  -{formatPKR(cart.discountPaisas)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>
                Shipping ({city})
                {shippingQuote && (
                  <span className="block text-[11px]">
                    {shippingQuote.rateName} · {shippingQuote.estimatedDaysMin}–
                    {shippingQuote.estimatedDaysMax} days
                  </span>
                )}
              </span>
              <span className="tabular-nums">
                {quoteLoading
                  ? "..."
                  : shippingPaisas === 0
                    ? "Free"
                    : formatPKR(shippingPaisas)}
              </span>
            </div>
            {codFeePaisas > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>COD Handling Fee</span>
                <span className="tabular-nums">{formatPKR(codFeePaisas)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
              <span>Total (PKR)</span>
              <span className="tabular-nums">{formatPKR(grandTotal)}</span>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={isPending || (paymentMethod === "cod" && codOverCap)}
            className="w-full"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Processing Order...
              </>
            ) : (
              <>Place Order · {formatPKR(grandTotal)}</>
            )}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" /> Prices & inventory verified
            server-side at order placement.
          </p>
        </div>
      </div>
    </form>
  );
}
