import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { integrationConfigs, storeSettings } from "@/server/db/schema";
import {
  decryptSecrets,
  encryptSecrets,
  maskSecret,
} from "@/server/security/crypto";
import { DEFAULT_BRAND_CONFIG, type BrandConfig } from "@/config/brand.config";

export type ProviderType = "payment" | "courier" | "storage" | "notification";

export interface ResolvedIntegrationConfig {
  providerType: ProviderType;
  providerKey: string;
  isEnabled: boolean;
  publicConfig: Record<string, string>;
  secrets: Record<string, string>;
  hasAllRequiredSecrets: boolean;
}

export async function getIntegrationConfig(
  providerType: ProviderType,
  providerKey: string,
  requiredSecretKeys: string[] = [],
  envFallback: {
    publicConfig?: Record<string, string | undefined>;
    secrets?: Record<string, string | undefined>;
  } = {}
): Promise<ResolvedIntegrationConfig> {
  const rows = await db
    .select()
    .from(integrationConfigs)
    .where(
      and(
        eq(integrationConfigs.providerType, providerType),
        eq(integrationConfigs.providerKey, providerKey)
      )
    )
    .limit(1);

  const row = rows[0];
  const dbPublic = row?.publicConfig ?? {};
  const dbSecrets = decryptSecrets(row?.encryptedSecrets);

  const mergedPublic: Record<string, string> = {};
  for (const [k, v] of Object.entries(envFallback.publicConfig ?? {})) {
    if (v?.trim()) mergedPublic[k] = v.trim();
  }
  for (const [k, v] of Object.entries(dbPublic)) {
    if (v?.trim()) mergedPublic[k] = v.trim();
  }

  const mergedSecrets: Record<string, string> = {};
  for (const [k, v] of Object.entries(envFallback.secrets ?? {})) {
    if (v?.trim()) mergedSecrets[k] = v.trim();
  }
  for (const [k, v] of Object.entries(dbSecrets)) {
    if (v?.trim()) mergedSecrets[k] = v.trim();
  }

  const hasAllRequiredSecrets = requiredSecretKeys.every(
    (key) => Boolean(mergedSecrets[key]?.trim())
  );

  // If enabled in DB, or if no DB row exists yet and all env secrets are explicitly provided
  const isEnabled = row
    ? row.isEnabled && hasAllRequiredSecrets
    : hasAllRequiredSecrets && requiredSecretKeys.length > 0;

  return {
    providerType,
    providerKey,
    isEnabled,
    publicConfig: mergedPublic,
    secrets: mergedSecrets,
    hasAllRequiredSecrets,
  };
}

export async function saveIntegrationConfig(params: {
  providerType: ProviderType;
  providerKey: string;
  isEnabled: boolean;
  publicConfig: Record<string, string>;
  newSecrets: Record<string, string>;
}): Promise<void> {
  const existing = await db
    .select()
    .from(integrationConfigs)
    .where(
      and(
        eq(integrationConfigs.providerType, params.providerType),
        eq(integrationConfigs.providerKey, params.providerKey)
      )
    )
    .limit(1);

  const existingSecrets = decryptSecrets(existing[0]?.encryptedSecrets);
  const mergedSecrets: Record<string, string> = { ...existingSecrets };

  for (const [k, v] of Object.entries(params.newSecrets)) {
    const trimmed = v.trim();
    if (trimmed && !trimmed.startsWith("••••")) {
      mergedSecrets[k] = trimmed;
    }
  }

  const encryptedSecrets =
    Object.keys(mergedSecrets).length > 0
      ? encryptSecrets(mergedSecrets)
      : null;

  if (existing.length > 0) {
    await db
      .update(integrationConfigs)
      .set({
        isEnabled: params.isEnabled,
        publicConfig: params.publicConfig,
        encryptedSecrets,
        updatedAt: new Date(),
      })
      .where(eq(integrationConfigs.id, existing[0].id));
  } else {
    await db.insert(integrationConfigs).values({
      providerType: params.providerType,
      providerKey: params.providerKey,
      isEnabled: params.isEnabled,
      publicConfig: params.publicConfig,
      encryptedSecrets,
    });
  }
}

export function maskSecretMap(
  secrets: Record<string, string>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(secrets)) {
    out[k] = maskSecret(v);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Store Settings (Brand Overrides, COD Policy, General Settings)
// ---------------------------------------------------------------------------

export interface CodPolicySettings {
  enabled: boolean;
  feePaisas: number;
  maxOrderPaisas: number | null;
  requirePhoneConfirmation: boolean;
}

export const DEFAULT_COD_POLICY: CodPolicySettings = {
  enabled: true,
  feePaisas: 0,
  maxOrderPaisas: 5_000_000, // Rs. 50,000 default cap for COD
  requirePhoneConfirmation: true,
};

export interface BankTransferPolicySettings {
  enabled: boolean;
  instructions: string;
}

export const DEFAULT_BANK_TRANSFER_POLICY: BankTransferPolicySettings = {
  enabled: true,
  instructions:
    "Transfer the exact order total via Raast / IBFT to any account listed below and upload your transaction receipt & TID for verification.",
};

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  try {
    const rows = await db
      .select()
      .from(storeSettings)
      .where(eq(storeSettings.key, key))
      .limit(1);
    if (!rows[0]) return fallback;
    return rows[0].value as T;
  } catch {
    return fallback;
  }
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  const existing = await db
    .select({ key: storeSettings.key })
    .from(storeSettings)
    .where(eq(storeSettings.key, key))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(storeSettings)
      .set({ value: value as unknown, updatedAt: new Date() })
      .where(eq(storeSettings.key, key));
  } else {
    await db.insert(storeSettings).values({
      key,
      value: value as unknown,
    });
  }
}

export async function getBrandSettings(): Promise<BrandConfig> {
  const overrides = await getSetting<Partial<BrandConfig>>("brand_profile", {});
  return {
    ...DEFAULT_BRAND_CONFIG,
    ...overrides,
    currency: DEFAULT_BRAND_CONFIG.currency,
    announcementBar: {
      ...DEFAULT_BRAND_CONFIG.announcementBar,
      ...(overrides.announcementBar ?? {}),
    },
    socials: {
      ...DEFAULT_BRAND_CONFIG.socials,
      ...(overrides.socials ?? {}),
    },
  };
}

export async function getCodPolicy(): Promise<CodPolicySettings> {
  const stored = await getSetting<Partial<CodPolicySettings>>("cod_policy", {});
  return { ...DEFAULT_COD_POLICY, ...stored };
}

export async function getBankTransferPolicy(): Promise<BankTransferPolicySettings> {
  const stored = await getSetting<Partial<BankTransferPolicySettings>>(
    "bank_transfer_policy",
    {}
  );
  return { ...DEFAULT_BANK_TRANSFER_POLICY, ...stored };
}
