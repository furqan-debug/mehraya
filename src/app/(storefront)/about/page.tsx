import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getBrandSettings } from "@/server/integrations/config.service";
import { MehrayaMonogram, MehrayaWordmark } from "@/components/shared/mehraya-logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Our Story & Philosophy",
  description:
    "MEHRAYA is a luxury home décor brand inspired by modern elegance, timeless beauty, and refined living.",
};

export default async function AboutPage() {
  const brand = await getBrandSettings();

  return (
    <div className="bg-[#e7e2db]">
      {/* Architectural Editorial Header */}
      <section className="relative overflow-hidden border-b border-[#c5bcb0] py-20 lg:py-28">
        <MehrayaMonogram
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-12 h-96 w-auto text-[#13100c]/[0.04]"
        />
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-10">
          <p className="luxury-eyebrow text-[#6c6052]">
            {brand.descriptor || "LUXURY HOME DÉCOR"}
          </p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl font-normal leading-[1.12] text-[#13100c] sm:text-5xl lg:text-6xl">
            Elevate Your Space.
            <br />
            <span className="italic text-[#3e3327]">
              Embrace Timeless Living.
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-sm font-light leading-[1.9] text-[#3e3327] sm:text-base">
            {brand.story}
          </p>
        </div>
      </section>

      {/* Slide 4 & 13 Vertical M-E-H-R-A-Y-A Espresso Column + Living Sanctuary Split */}
      <section className="border-b border-[#c5bcb0]">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 overflow-hidden bg-[#ddd6cc]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/hero-sanctuary.webp"
              alt="Mehraya living sanctuary"
              className="h-full min-h-[380px] w-full object-cover"
            />
          </div>

          {/* Signature Vertical Espresso Architectural Band (Slides 4 & 13) */}
          <div className="hidden lg:flex lg:col-span-2 flex-col items-center justify-center bg-[#13100c] py-12 text-[#aba093]">
            {["M", "E", "H", "R", "A", "Y", "A"].map((letter) => (
              <span
                key={letter}
                className="font-serif text-3xl leading-[1.45] tracking-widest text-[#aba093]/85"
              >
                {letter}
              </span>
            ))}
          </div>

          <div className="lg:col-span-5 flex flex-col justify-center px-6 py-14 sm:px-12 lg:py-20 space-y-6">
            <p className="luxury-eyebrow text-[#6c6052]">Our Philosophy</p>
            <h2 className="font-serif text-3xl text-[#13100c]">
              {brand.philosophy}
            </h2>
            <p className="text-sm font-light leading-[1.85] text-[#3e3327]">
              More than just décor, Mehraya is a celebration of elegance,
              thoughtful details, and the beauty of living. Every vessel,
              candle, sculpture, and woven textile is selected for tactile
              honesty and enduring harmony.
            </p>
            <div>
              <Button asChild>
                <Link href="/products">
                  Explore the Collection <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Slide 9 Vision / Mission / Promise */}
      <section className="border-b border-[#c5bcb0] bg-[#f0ece4] py-20">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="border border-[#aba093] bg-[#e7e2db] p-9 text-center">
              <h3 className="font-serif text-xl text-[#13100c]">Our Vision</h3>
              <p className="mt-4 text-xs leading-[1.85] text-[#3e3327]">
                {brand.vision}
              </p>
            </div>
            <div className="bg-[#13100c] p-9 text-center text-[#e7e2db]">
              <h3 className="font-serif text-xl text-[#c9a97e]">Our Mission</h3>
              <p className="mt-4 text-xs leading-[1.85] text-[#e7e2db]/85">
                {brand.mission}
              </p>
            </div>
            <div className="border border-[#aba093] bg-[#e7e2db] p-9 text-center">
              <h3 className="font-serif text-xl text-[#13100c]">
                Our Brand Promise
              </h3>
              <p className="mt-4 text-xs leading-[1.85] text-[#3e3327]">
                {brand.promise}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Slide 11 Packaging & Presentation */}
      <section className="mx-auto max-w-[1260px] px-4 py-20 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <p className="luxury-eyebrow text-[#6c6052]">
              Bringing Elegance Into Every Detail
            </p>
            <h2 className="font-serif text-3xl text-[#13100c]">
              Signature Presentation & Packaging
            </h2>
            <p className="text-sm font-light leading-[1.85] text-[#3e3327]">
              Each Mehraya order is carefully encased in our textured stone
              rigid boxes sealed with the custom Mehraya monogram crest—crafted
              for safe nationwide courier transit across Pakistan and effortless
              gifting straight from delivery.
            </p>
            <div className="pt-2">
              <MehrayaWordmark className="h-7 w-auto text-[#13100c]" />
            </div>
          </div>
          <div className="lg:col-span-6 overflow-hidden border border-[#aba093]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/packaging-boxes.webp"
              alt="Mehraya embossed rigid packaging boxes"
              className="w-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
