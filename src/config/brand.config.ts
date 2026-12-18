/**
 * Centralized Brand & Storefront Placeholder Configuration.
 *
 * Official brand guidelines (logo, typography, palette, identity) can be adopted
 * later by editing this file and `src/styles/tokens.css` (and/or updating Store
 * Settings in `/admin/settings`) without structural changes to any page or component.
 */

export interface BrandConfig {
  readonly name: string;
  readonly legalName: string;
  readonly tagline: string;
  readonly description: string;
  readonly logoUrl: string | null;
  readonly logoMarkText: string;
  readonly supportEmail: string;
  readonly supportPhone: string;
  readonly whatsappNumber: string;
  readonly address: string;
  readonly currency: {
    readonly code: "PKR";
    readonly symbol: "Rs.";
    readonly locale: "en-PK";
  };
  readonly announcementBar: {
    readonly enabled: boolean;
    readonly text: string;
    readonly href: string;
  };
  readonly socials: {
    readonly instagram: string | null;
    readonly facebook: string | null;
    readonly whatsapp: string | null;
  };
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  name: "STOREFRONT",
  legalName: "Storefront Commerce (Pvt.) Ltd.",
  tagline: "Modern Essentials — Nationwide Delivery Across Pakistan",
  description:
    "Curated everyday essentials delivered nationwide across Pakistan with Cash on Delivery, Bank Transfer, and secure checkout.",
  logoUrl: null,
  logoMarkText: "ST",
  supportEmail: "support@storefront.example.pk",
  supportPhone: "+92 300 0000000",
  whatsappNumber: "+923000000000",
  address: "Lahore, Punjab, Pakistan",
  currency: {
    code: "PKR",
    symbol: "Rs.",
    locale: "en-PK",
  },
  announcementBar: {
    enabled: true,
    text: "Free nationwide shipping across Pakistan on orders above Rs. 5,000 · Cash on Delivery available",
    href: "/products",
  },
  socials: {
    instagram: null,
    facebook: null,
    whatsapp: null,
  },
};
