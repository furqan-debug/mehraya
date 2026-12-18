import { db } from "@/server/db";
import { customerNotifications, notificationLogs } from "@/server/db/schema";
import { getIntegrationConfig } from "../config.service";

export interface DispatchOrderNotificationInput {
  orderId: number;
  userId: number | null;
  customerPhoneE164: string;
  eventType: string;
  title: string;
  message: string;
  linkHref?: string;
}

export async function listNotificationProviderStatuses() {
  const [whatsapp, sms] = await Promise.all([
    getIntegrationConfig(
      "notification",
      "whatsapp",
      ["accessToken", "phoneNumberId"],
      {
        secrets: {
          accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
          phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
        },
      }
    ),
    getIntegrationConfig("notification", "sms", ["apiUrl", "apiKey"], {
      publicConfig: {
        senderId: process.env.SMS_SENDER_ID || "STORE",
      },
      secrets: {
        apiUrl: process.env.SMS_API_URL,
        apiKey: process.env.SMS_API_KEY,
      },
    }),
  ]);

  return {
    whatsapp: {
      isConfigured: whatsapp.hasAllRequiredSecrets,
      isEnabled: whatsapp.isEnabled,
      missingFields: [
        ...(whatsapp.secrets.accessToken ? [] : ["Access Token"]),
        ...(whatsapp.secrets.phoneNumberId ? [] : ["Phone Number ID"]),
      ],
    },
    sms: {
      isConfigured: sms.hasAllRequiredSecrets,
      isEnabled: sms.isEnabled,
      senderId: sms.publicConfig.senderId || "STORE",
      missingFields: [
        ...(sms.secrets.apiUrl ? [] : ["SMS API URL"]),
        ...(sms.secrets.apiKey ? [] : ["SMS API Key"]),
      ],
    },
  };
}

/**
 * Dispatches an order lifecycle notification:
 * 1. Always records an In-App notification when the customer has an account.
 * 2. Dispatches live WhatsApp Cloud API / SMS messages ONLY when real credentials
 *    are configured and enabled; otherwise records `skipped_unconfigured` transparently.
 */
export async function dispatchOrderNotification(
  input: DispatchOrderNotificationInput
): Promise<void> {
  // 1. In-App Notification
  if (input.userId) {
    await db.insert(customerNotifications).values({
      userId: input.userId,
      title: input.title,
      message: input.message,
      linkHref: input.linkHref ?? null,
    });
    await db.insert(notificationLogs).values({
      orderId: input.orderId,
      userId: input.userId,
      channel: "in_app",
      recipient: `user:${input.userId}`,
      eventType: input.eventType,
      messagePreview: `${input.title}: ${input.message}`,
      status: "sent",
      providerResponse: "Stored in customer notification center",
    });
  }

  // 2. WhatsApp Business Cloud API
  const waCfg = await getIntegrationConfig(
    "notification",
    "whatsapp",
    ["accessToken", "phoneNumberId"],
    {
      secrets: {
        accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
        phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      },
    }
  );

  if (waCfg.isEnabled && waCfg.hasAllRequiredSecrets) {
    try {
      const recipientDigits = input.customerPhoneE164.replace(/[^\d]/g, "");
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(waCfg.secrets.phoneNumberId)}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${waCfg.secrets.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: recipientDigits,
            type: "text",
            text: { body: `${input.title}\n${input.message}` },
          }),
        }
      );
      const bodyText = await res.text();
      await db.insert(notificationLogs).values({
        orderId: input.orderId,
        userId: input.userId,
        channel: "whatsapp",
        recipient: input.customerPhoneE164,
        eventType: input.eventType,
        messagePreview: input.message,
        status: res.ok ? "sent" : "failed",
        providerResponse: bodyText.slice(0, 500),
      });
    } catch (error) {
      await db.insert(notificationLogs).values({
        orderId: input.orderId,
        userId: input.userId,
        channel: "whatsapp",
        recipient: input.customerPhoneE164,
        eventType: input.eventType,
        messagePreview: input.message,
        status: "failed",
        providerResponse:
          error instanceof Error ? error.message : "WhatsApp dispatch error",
      });
    }
  } else {
    await db.insert(notificationLogs).values({
      orderId: input.orderId,
      userId: input.userId,
      channel: "whatsapp",
      recipient: input.customerPhoneE164,
      eventType: input.eventType,
      messagePreview: input.message,
      status: "skipped_unconfigured",
      providerResponse:
        "WhatsApp Cloud API credentials are not configured/enabled",
    });
  }

  // 3. SMS Gateway Adapter
  const smsCfg = await getIntegrationConfig("notification", "sms", ["apiUrl", "apiKey"], {
    publicConfig: { senderId: process.env.SMS_SENDER_ID || "STORE" },
    secrets: {
      apiUrl: process.env.SMS_API_URL,
      apiKey: process.env.SMS_API_KEY,
    },
  });

  if (smsCfg.isEnabled && smsCfg.hasAllRequiredSecrets) {
    try {
      const res = await fetch(smsCfg.secrets.apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${smsCfg.secrets.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: input.customerPhoneE164,
          from: smsCfg.publicConfig.senderId || "STORE",
          message: `${input.title} — ${input.message}`,
        }),
      });
      const bodyText = await res.text();
      await db.insert(notificationLogs).values({
        orderId: input.orderId,
        userId: input.userId,
        channel: "sms",
        recipient: input.customerPhoneE164,
        eventType: input.eventType,
        messagePreview: input.message,
        status: res.ok ? "sent" : "failed",
        providerResponse: bodyText.slice(0, 500),
      });
    } catch (error) {
      await db.insert(notificationLogs).values({
        orderId: input.orderId,
        userId: input.userId,
        channel: "sms",
        recipient: input.customerPhoneE164,
        eventType: input.eventType,
        messagePreview: input.message,
        status: "failed",
        providerResponse:
          error instanceof Error ? error.message : "SMS dispatch error",
      });
    }
  } else {
    await db.insert(notificationLogs).values({
      orderId: input.orderId,
      userId: input.userId,
      channel: "sms",
      recipient: input.customerPhoneE164,
      eventType: input.eventType,
      messagePreview: input.message,
      status: "skipped_unconfigured",
      providerResponse: "SMS gateway credentials are not configured/enabled",
    });
  }
}
