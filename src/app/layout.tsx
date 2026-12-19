import type { Metadata } from "next";
import { Playfair_Display, Montserrat } from "next/font/google";
import "./globals.css";
import { getBrandSettings } from "@/server/integrations/config.service";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandSettings();
  return {
    title: {
      default: `${brand.name} — ${brand.descriptor || "Luxury Home Décor"}`,
      template: `%s | ${brand.name}`,
    },
    description: brand.description,
    openGraph: {
      type: "website",
      locale: "en_PK",
      siteName: brand.name,
      title: `${brand.name} — ${brand.tagline}`,
      description: brand.description,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${montserrat.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased selection:bg-[#13100c] selection:text-[#e7e2db]">
        {children}
      </body>
    </html>
  );
}
