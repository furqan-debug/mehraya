import { asc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import {
  shippingRates,
  shippingZones,
  type CourierCode,
} from "@/server/db/schema";
import { getIntegrationConfig } from "../config.service";

export interface ShippingQuote {
  zoneId: number;
  zoneName: string;
  rateId: number;
  rateName: string;
  costPaisas: number;
  freeShippingApplied: boolean;
  freeShippingThresholdPaisas: number | null;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
}

/**
 * Pure server-side Pakistani shipping fee calculator.
 * Matches highest-priority active shipping zone by explicit city, then province,
 * then fallback default zone. Applies free-shipping thresholds & weight slabs.
 */
export async function calculateShippingQuote(params: {
  city: string;
  province: string;
  subtotalPaisas: number;
  totalWeightGrams: number;
  executor?: Pick<typeof db, "select">;
}): Promise<ShippingQuote> {
  const exec = params.executor ?? db;
  const zones = await exec
    .select()
    .from(shippingZones)
    .where(eq(shippingZones.isActive, true))
    .orderBy(asc(shippingZones.priority), asc(shippingZones.id));

  const cityNorm = params.city.trim().toLowerCase();
  const provinceNorm = params.province.trim().toLowerCase();

  let matchedZone = zones.find((z) =>
    z.cities.some((c) => c.trim().toLowerCase() === cityNorm)
  );
  if (!matchedZone) {
    matchedZone = zones.find((z) =>
      z.provinces.some((p) => p.trim().toLowerCase() === provinceNorm)
    );
  }
  if (!matchedZone) {
    matchedZone = zones.find((z) => z.isDefault) ?? zones[0];
  }

  if (!matchedZone) {
    // Fallback if no shipping zone has been seeded yet
    return {
      zoneId: 0,
      zoneName: "Nationwide Standard",
      rateId: 0,
      rateName: "Standard Courier Delivery",
      costPaisas: params.subtotalPaisas >= 500_000 ? 0 : 25_000,
      freeShippingApplied: params.subtotalPaisas >= 500_000,
      freeShippingThresholdPaisas: 500_000,
      estimatedDaysMin: 2,
      estimatedDaysMax: 5,
    };
  }

  const rates = await exec
    .select()
    .from(shippingRates)
    .where(eq(shippingRates.zoneId, matchedZone.id));

  const activeRate = rates.find((r) => r.isActive) ?? rates[0];
  if (!activeRate) {
    return {
      zoneId: matchedZone.id,
      zoneName: matchedZone.name,
      rateId: 0,
      rateName: "Standard Courier Delivery",
      costPaisas: 25_000,
      freeShippingApplied: false,
      freeShippingThresholdPaisas: null,
      estimatedDaysMin: 2,
      estimatedDaysMax: 5,
    };
  }

  const qualifiesForFree =
    activeRate.freeShippingThresholdPaisas !== null &&
    params.subtotalPaisas >= activeRate.freeShippingThresholdPaisas;

  if (qualifiesForFree) {
    return {
      zoneId: matchedZone.id,
      zoneName: matchedZone.name,
      rateId: activeRate.id,
      rateName: activeRate.name,
      costPaisas: 0,
      freeShippingApplied: true,
      freeShippingThresholdPaisas: activeRate.freeShippingThresholdPaisas,
      estimatedDaysMin: activeRate.estimatedDaysMin,
      estimatedDaysMax: activeRate.estimatedDaysMax,
    };
  }

  const extraGrams = Math.max(
    0,
    params.totalWeightGrams - activeRate.baseWeightGrams
  );
  const extraKgs = Math.ceil(extraGrams / 1000);
  const weightSurcharge = extraKgs * activeRate.perKgSurchargePaisas;

  return {
    zoneId: matchedZone.id,
    zoneName: matchedZone.name,
    rateId: activeRate.id,
    rateName: activeRate.name,
    costPaisas: activeRate.baseRatePaisas + weightSurcharge,
    freeShippingApplied: false,
    freeShippingThresholdPaisas: activeRate.freeShippingThresholdPaisas,
    estimatedDaysMin: activeRate.estimatedDaysMin,
    estimatedDaysMax: activeRate.estimatedDaysMax,
  };
}

// ---------------------------------------------------------------------------
// Modular Pakistani Courier Adapters (PostEx, Leopards, TCS + Manual Dispatch)
// ---------------------------------------------------------------------------

export interface CourierStatusInfo {
  code: Exclude<CourierCode, "manual">;
  displayName: string;
  description: string;
  isConfigured: boolean;
  isEnabled: boolean;
  missingFields: string[];
}

export async function listCourierStatuses(): Promise<CourierStatusInfo[]> {
  const [postex, leopards, tcs] = await Promise.all([
    getIntegrationConfig("courier", "postex", ["apiToken"], {
      secrets: { apiToken: process.env.POSTEX_API_TOKEN },
    }),
    getIntegrationConfig("courier", "leopards", ["apiKey", "apiPassword"], {
      secrets: {
        apiKey: process.env.LEOPARDS_API_KEY,
        apiPassword: process.env.LEOPARDS_API_PASSWORD,
      },
    }),
    getIntegrationConfig("courier", "tcs", ["clientId", "username", "password"], {
      secrets: {
        clientId: process.env.TCS_CLIENT_ID,
        username: process.env.TCS_USERNAME,
        password: process.env.TCS_PASSWORD,
      },
    }),
  ]);

  return [
    {
      code: "postex",
      displayName: "PostEx",
      description:
        "Automated COD & prepaid consignment booking and real-time tracking across Pakistan.",
      isConfigured: postex.hasAllRequiredSecrets,
      isEnabled: postex.isEnabled,
      missingFields: postex.secrets.apiToken ? [] : ["API Token"],
    },
    {
      code: "leopards",
      displayName: "Leopards Courier",
      description:
        "Nationwide COD and overnight parcel booking via Leopards Merchant API.",
      isConfigured: leopards.hasAllRequiredSecrets,
      isEnabled: leopards.isEnabled,
      missingFields: [
        ...(leopards.secrets.apiKey ? [] : ["API Key"]),
        ...(leopards.secrets.apiPassword ? [] : ["API Password"]),
      ],
    },
    {
      code: "tcs",
      displayName: "TCS Express",
      description:
        "TCS Express & COD shipment booking and consignment tracking integration.",
      isConfigured: tcs.hasAllRequiredSecrets,
      isEnabled: tcs.isEnabled,
      missingFields: [
        ...(tcs.secrets.clientId ? [] : ["Client ID"]),
        ...(tcs.secrets.username ? [] : ["Username"]),
        ...(tcs.secrets.password ? [] : ["Password"]),
      ],
    },
  ];
}

export interface BookCourierShipmentInput {
  courierCode: Exclude<CourierCode, "manual">;
  orderNumber: string;
  recipientName: string;
  recipientPhoneE164: string;
  city: string;
  address: string;
  codAmountPaisas: number;
  weightGrams: number;
  itemSummary: string;
}

export interface BookedCourierResult {
  trackingNumber: string;
  trackingUrl: string | null;
  courierName: string;
}

/**
 * Books a live shipment via the selected Pakistani courier API.
 * Strictly validates real credentials — never fakes a consignment number.
 */
export async function bookLiveCourierShipment(
  input: BookCourierShipmentInput
): Promise<BookedCourierResult> {
  if (input.courierCode === "postex") {
    const cfg = await getIntegrationConfig("courier", "postex", ["apiToken"], {
      secrets: { apiToken: process.env.POSTEX_API_TOKEN },
    });
    if (!cfg.isEnabled || !cfg.hasAllRequiredSecrets) {
      throw new Error(
        "PostEx API is not configured. Configure your PostEx API Token in Admin -> Shipping or use Manual Dispatch."
      );
    }

    const res = await fetch(
      "https://api.postex.pk/services/integration/api/order/v3/create-order",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: cfg.secrets.apiToken,
        },
        body: JSON.stringify({
          orderRefNumber: input.orderNumber,
          invoicePayment: Math.round(input.codAmountPaisas / 100),
          orderDetail: input.itemSummary,
          customerName: input.recipientName,
          customerPhone: input.recipientPhoneE164,
          deliveryAddress: input.address,
          cityName: input.city,
          invoiceDivision: 1,
          items: 1,
          orderType: "Normal",
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`PostEx API booking failed (${res.status}): ${err}`);
    }

    const data = (await res.json()) as { dist?: { trackingNumber?: string } };
    const trackingNumber = data.dist?.trackingNumber;
    if (!trackingNumber) {
      throw new Error("PostEx did not return a trackingNumber.");
    }

    return {
      courierName: "PostEx",
      trackingNumber,
      trackingUrl: `https://postex.pk/tracking?cn=${encodeURIComponent(trackingNumber)}`,
    };
  }

  if (input.courierCode === "leopards") {
    const cfg = await getIntegrationConfig(
      "courier",
      "leopards",
      ["apiKey", "apiPassword"],
      {
        secrets: {
          apiKey: process.env.LEOPARDS_API_KEY,
          apiPassword: process.env.LEOPARDS_API_PASSWORD,
        },
      }
    );
    if (!cfg.isEnabled || !cfg.hasAllRequiredSecrets) {
      throw new Error(
        "Leopards Courier API is not configured. Configure API credentials in Admin -> Shipping or use Manual Dispatch."
      );
    }

    const res = await fetch(
      "https://merchantapi.leopardscourier.com/api/bookPacket/format/json/",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: cfg.secrets.apiKey,
          api_password: cfg.secrets.apiPassword,
          booked_packet_weight: Math.max(250, input.weightGrams),
          booked_packet_no_piece: 1,
          booked_packet_collect_amount: Math.round(input.codAmountPaisas / 100),
          booked_packet_order_id: input.orderNumber,
          destination_city: input.city,
          consignment_name_eng: input.recipientName,
          consignment_phone: input.recipientPhoneE164,
          consignment_address: input.address,
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Leopards API booking failed (${res.status}): ${err}`);
    }

    const data = (await res.json()) as {
      status?: number;
      track_number?: string;
      error?: string;
    };
    if (!data.track_number) {
      throw new Error(
        data.error || "Leopards API did not return a track_number."
      );
    }

    return {
      courierName: "Leopards Courier",
      trackingNumber: data.track_number,
      trackingUrl: `https://www.leopardscourier.com/leopards-tracking?track_number=${encodeURIComponent(data.track_number)}`,
    };
  }

  // TCS Express
  const cfg = await getIntegrationConfig(
    "courier",
    "tcs",
    ["clientId", "username", "password"],
    {
      secrets: {
        clientId: process.env.TCS_CLIENT_ID,
        username: process.env.TCS_USERNAME,
        password: process.env.TCS_PASSWORD,
      },
    }
  );
  if (!cfg.isEnabled || !cfg.hasAllRequiredSecrets) {
    throw new Error(
      "TCS Express API is not configured. Configure credentials in Admin -> Shipping or use Manual Dispatch."
    );
  }

  const res = await fetch(
    "https://api.tcscourier.com/production/v1/cod/create-order",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-IBM-Client-Id": cfg.secrets.clientId,
      },
      body: JSON.stringify({
        userName: cfg.secrets.username,
        password: cfg.secrets.password,
        consigneeName: input.recipientName,
        consigneeAddress: input.address,
        consigneeMobNo: input.recipientPhoneE164,
        destinationCityName: input.city,
        weight: (Math.max(250, input.weightGrams) / 1000).toFixed(2),
        pieces: 1,
        codAmount: Math.round(input.codAmountPaisas / 100),
        customerReferenceNo: input.orderNumber,
        productDetails: input.itemSummary,
      }),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`TCS API booking failed (${res.status}): ${err}`);
  }

  const data = (await res.json()) as { returnStatus?: { status?: string }; detail?: string };
  const cn = data.detail?.match(/\d{8,}/)?.[0];
  if (!cn) {
    throw new Error("TCS API did not return a consignment number.");
  }

  return {
    courierName: "TCS Express",
    trackingNumber: cn,
    trackingUrl: `https://www.tcsexpress.com/track/${encodeURIComponent(cn)}`,
  };
}
