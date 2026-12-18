import crypto from "crypto";
import {
  getIntegrationConfig,
  type ResolvedIntegrationConfig,
} from "../config.service";

export type OnlinePaymentProviderCode = "safepay" | "payfast";

export interface GatewaySessionInput {
  orderNumber: string;
  amountPaisas: number;
  customerEmail: string;
  customerPhoneE164: string;
  returnUrl: string;
  cancelUrl: string;
}

export interface GatewaySessionResult {
  provider: OnlinePaymentProviderCode;
  checkoutUrl: string;
  providerReference: string;
}

export interface GatewayStatusInfo {
  code: OnlinePaymentProviderCode;
  displayName: string;
  description: string;
  isConfigured: boolean;
  isEnabled: boolean;
  environment: string;
  missingFields: string[];
}

export async function getSafepayConfig(): Promise<ResolvedIntegrationConfig> {
  return getIntegrationConfig(
    "payment",
    "safepay",
    ["apiKey", "secretKey", "webhookSecret"],
    {
      publicConfig: {
        environment: process.env.SAFEPAY_ENVIRONMENT || "sandbox",
      },
      secrets: {
        apiKey: process.env.SAFEPAY_API_KEY,
        secretKey: process.env.SAFEPAY_SECRET_KEY,
        webhookSecret: process.env.SAFEPAY_WEBHOOK_SECRET,
      },
    }
  );
}

export async function getPayFastConfig(): Promise<ResolvedIntegrationConfig> {
  return getIntegrationConfig(
    "payment",
    "payfast",
    ["merchantId", "securedKey"],
    {
      publicConfig: {
        environment: process.env.PAYFAST_ENVIRONMENT || "sandbox",
      },
      secrets: {
        merchantId: process.env.PAYFAST_MERCHANT_ID,
        securedKey: process.env.PAYFAST_SECURED_KEY,
      },
    }
  );
}

export async function listOnlinePaymentGatewayStatuses(): Promise<
  GatewayStatusInfo[]
> {
  const [safepay, payfast] = await Promise.all([
    getSafepayConfig(),
    getPayFastConfig(),
  ]);

  const spMissing: string[] = [];
  if (!safepay.secrets.apiKey) spMissing.push("API Key");
  if (!safepay.secrets.secretKey) spMissing.push("Secret Key");
  if (!safepay.secrets.webhookSecret) spMissing.push("Webhook Secret");

  const pfMissing: string[] = [];
  if (!payfast.secrets.merchantId) pfMissing.push("Merchant ID");
  if (!payfast.secrets.securedKey) pfMissing.push("Secured Key");

  return [
    {
      code: "safepay",
      displayName: "Safepay Pakistan",
      description:
        "Accept Visa, Mastercard, UnionPay, and local Pakistani debit/credit cards via Safepay hosted checkout.",
      isConfigured: safepay.hasAllRequiredSecrets,
      isEnabled: safepay.isEnabled,
      environment: safepay.publicConfig.environment || "sandbox",
      missingFields: spMissing,
    },
    {
      code: "payfast",
      displayName: "PayFast Pakistan",
      description:
        "Accept Pakistani bank accounts, Raast, mobile wallets, and cards via PayFast hosted checkout.",
      isConfigured: payfast.hasAllRequiredSecrets,
      isEnabled: payfast.isEnabled,
      environment: payfast.publicConfig.environment || "sandbox",
      missingFields: pfMissing,
    },
  ];
}

/**
 * Initiates a real hosted checkout session with Safepay or PayFast.
 * Strictly refuses to simulate a payment if live credentials are missing or invalid.
 */
export async function initiateOnlinePaymentSession(
  provider: OnlinePaymentProviderCode,
  input: GatewaySessionInput
): Promise<GatewaySessionResult> {
  const amountPkr = (input.amountPaisas / 100).toFixed(2);

  if (provider === "safepay") {
    const cfg = await getSafepayConfig();
    if (!cfg.isEnabled || !cfg.hasAllRequiredSecrets) {
      throw new Error(
        "Safepay is not configured or enabled. Add valid Safepay credentials in Admin -> Payments."
      );
    }

    const baseUrl =
      cfg.publicConfig.environment === "production"
        ? "https://api.getsafepay.com"
        : "https://sandbox.api.getsafepay.com";

    const response = await fetch(`${baseUrl}/order/v1/init`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-SFPY-MERCHANT-SECRET": cfg.secrets.secretKey,
      },
      body: JSON.stringify({
        client: cfg.secrets.apiKey,
        amount: Number(amountPkr),
        currency: "PKR",
        environment:
          cfg.publicConfig.environment === "production"
            ? "production"
            : "sandbox",
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `Safepay session initialization failed (${response.status}): ${body}`
      );
    }

    const payload = (await response.json()) as {
      data?: { token?: string };
    };
    const tracker = payload.data?.token;
    if (!tracker) {
      throw new Error("Safepay did not return a checkout tracker token.");
    }

    const checkoutHost =
      cfg.publicConfig.environment === "production"
        ? "https://getsafepay.com"
        : "https://sandbox.api.getsafepay.com";

    const params = new URLSearchParams({
      env:
        cfg.publicConfig.environment === "production"
          ? "production"
          : "sandbox",
      beacon: tracker,
      order_id: input.orderNumber,
      redirect_url: input.returnUrl,
      cancel_url: input.cancelUrl,
    });

    return {
      provider: "safepay",
      providerReference: tracker,
      checkoutUrl: `${checkoutHost}/checkout/pay?${params.toString()}`,
    };
  }

  // PayFast Pakistan
  const cfg = await getPayFastConfig();
  if (!cfg.isEnabled || !cfg.hasAllRequiredSecrets) {
    throw new Error(
      "PayFast Pakistan is not configured or enabled. Add valid PayFast credentials in Admin -> Payments."
    );
  }

  const tokenEndpoint =
    cfg.publicConfig.environment === "production"
      ? "https://ipg1.apps.net.pk/Ecommerce/api/Transaction/GetAccessToken"
      : "https://ipguat.apps.net.pk/Ecommerce/api/Transaction/GetAccessToken";

  const formBody = new URLSearchParams({
    MERCHANT_ID: cfg.secrets.merchantId,
    SECURED_KEY: cfg.secrets.securedKey,
    BASKET_ID: input.orderNumber,
    TXNAMT: amountPkr,
    CURRENCY_CODE: "PKR",
  });

  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formBody.toString(),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `PayFast token handshake failed (${response.status}): ${body}`
    );
  }

  const data = (await response.json()) as { ACCESS_TOKEN?: string };
  if (!data.ACCESS_TOKEN) {
    throw new Error("PayFast did not return a valid ACCESS_TOKEN.");
  }

  const postHost =
    cfg.publicConfig.environment === "production"
      ? "https://ipg1.apps.net.pk/Ecommerce/api/Transaction/PostTransaction"
      : "https://ipguat.apps.net.pk/Ecommerce/api/Transaction/PostTransaction";

  const query = new URLSearchParams({
    MERCHANT_ID: cfg.secrets.merchantId,
    TOKEN: data.ACCESS_TOKEN,
    BASKET_ID: input.orderNumber,
    TXNAMT: amountPkr,
    CURRENCY_CODE: "PKR",
    SUCCESS_URL: input.returnUrl,
    FAILURE_URL: input.cancelUrl,
    CUSTOMER_EMAIL_ADDRESS: input.customerEmail,
    CUSTOMER_MOBILE_NO: input.customerPhoneE164,
  });

  return {
    provider: "payfast",
    providerReference: data.ACCESS_TOKEN,
    checkoutUrl: `${postHost}?${query.toString()}`,
  };
}

export async function verifySafepayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): Promise<boolean> {
  if (!signatureHeader) return false;
  const cfg = await getSafepayConfig();
  if (!cfg.secrets.webhookSecret) return false;
  const expected = crypto
    .createHmac("sha512", cfg.secrets.webhookSecret)
    .update(rawBody)
    .digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signatureHeader.trim(), "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function verifyPayFastValidationHash(params: {
  basketId: string;
  errCode: string;
  validationHash: string | null;
}): Promise<boolean> {
  if (!params.validationHash) return false;
  const cfg = await getPayFastConfig();
  if (!cfg.secrets.merchantId || !cfg.secrets.securedKey) return false;
  const input = `${params.basketId}|${cfg.secrets.securedKey}|${cfg.secrets.merchantId}|${params.errCode}`;
  const expected = crypto.createHash("sha256").update(input).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(params.validationHash.trim().toLowerCase(), "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
