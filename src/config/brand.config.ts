/**
 * Official MEHRAYA — Luxury Home Décor Brand Configuration.
 *
 * Grounded directly in the 14-page Mehraya Brand Guideline book.
 * Runtime overrides remain configurable via `/admin/settings`.
 */

export interface BrandConfig {
  readonly name: string;
  readonly descriptor: string;
  readonly legalName: string;
  readonly tagline: string;
  readonly philosophy: string;
  readonly description: string;
  readonly story: string;
  readonly vision: string;
  readonly mission: string;
  readonly promise: string;
  readonly logoUrl: string | null;
  readonly logoMarkText: string;
  readonly supportEmail: string;
  readonly supportPhone: string;
  readonly whatsappNumber: string;
  readonly address: string;
  readonly freeShippingThresholdPkr: number;
  readonly currency: {
    readonly code: "PKR";
    readonly symbol: "PKR";
    readonly locale: "en-PK";
  };
  readonly announcementBar: {
    readonly enabled: boolean;
    readonly leftText: string;
    readonly text: string;
    readonly rightText: string;
    readonly href: string;
  };
  readonly socials: {
    readonly instagram: string | null;
    readonly facebook: string | null;
    readonly whatsapp: string | null;
  };
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  name: "MEHRAYA",
  descriptor: "LUXURY HOME DÉCOR",
  legalName: "Mehraya Home Décor (Pvt.) Ltd.",
  tagline: "Elevate Your Space. Embrace Timeless Living.",
  philosophy: "Modern Luxury · Timeless Elegance · Refined Simplicity",
  description:
    "More than just décor, Mehraya is a celebration of elegance, thoughtful details, and the beauty of living. Curated luxury home décor delivered across Pakistan.",
  story:
    "MEHRAYA is a luxury home décor brand inspired by modern elegance, timeless beauty, and refined living. We believe that every space tells a story. Through thoughtfully curated decorative pieces, sophisticated textures, and elegant details, MEHRAYA transforms ordinary interiors into beautiful living experiences.",
  vision:
    "To become a distinguished luxury home décor brand, inspiring beautiful living through timeless designs, refined details, and elegant spaces.",
  mission:
    "To curate thoughtfully designed home décor pieces that bring warmth, beauty, and refined elegance into everyday living.",
  promise:
    "We promise to deliver timeless designs, exceptional quality, and carefully selected details that transform every house into a beautiful home.",
  logoUrl: null,
  logoMarkText: "M",
  supportEmail: "concierge@mehraya.pk",
  supportPhone: "+92 300 0000000",
  whatsappNumber: "+923000000000",
  address: "Lahore, Pakistan",
  freeShippingThresholdPkr: 7000,
  currency: {
    code: "PKR",
    symbol: "PKR",
    locale: "en-PK",
  },
  announcementBar: {
    enabled: true,
    leftText: "Free Shipping on Orders Over PKR 7,000",
    text: "Elevate Your Space. Define Your Style.",
    rightText: "Easy Returns | 7 Days Return",
    href: "/products",
  },
  socials: {
    instagram: "https://instagram.com",
    facebook: null,
    whatsapp: null,
  },
};
