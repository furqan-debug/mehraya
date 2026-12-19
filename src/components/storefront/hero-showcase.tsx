"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { MehrayaMonogram } from "@/components/shared/mehraya-logo";
import { Button } from "@/components/ui/button";

const HERO_SLIDES = [
  {
    index: "01",
    eyebrow: "LUXURY HOME DÉCOR",
    headlineLines: ["HOME,", "IN A MORE", "BEAUTIFUL WAY"],
    lead: "Timeless home décor for modern living.",
    ctaLabel: "Shop Collection",
    ctaHref: "/products",
    image: "/brand/hero-still-life.webp",
    imageAlt: "Mehraya signature amber candle, ceramic travertine vase, and marble bowl",
    darkOverlay: false,
  },
  {
    index: "02",
    eyebrow: "CURATED SANCTUARIES",
    headlineLines: ["WARMTH,", "TEXTURE &", "QUIET LUXURY"],
    lead: "Sculptural objects, artisanal throws, and soft ambient lighting curated for refined interiors.",
    ctaLabel: "Explore New Season",
    ctaHref: "/products?newArrival=1",
    image: "/brand/hero-sanctuary.webp",
    imageAlt: "Mehraya luxury living room sanctuary",
    darkOverlay: true,
  },
  {
    index: "03",
    eyebrow: "THE ART OF GIFTING",
    headlineLines: ["THOUGHTFUL", "DETAILS IN", "EVERY PIECE"],
    lead: "Presented in signature Mehraya embossed gift boxes with nationwide delivery across Pakistan.",
    ctaLabel: "Shop Bestsellers",
    ctaHref: "/products?bestseller=1",
    image: "/brand/packaging-boxes.webp",
    imageAlt: "Mehraya luxury embossed gift boxes",
    darkOverlay: true,
  },
] as const;

export function HeroShowcase() {
  const [active, setActive] = React.useState(0);
  const slide = HERO_SLIDES[active];

  function prev() {
    setActive((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }

  function next() {
    setActive((i) => (i + 1) % HERO_SLIDES.length);
  }

  return (
    <section className="relative overflow-hidden border-b border-[#c5bcb0] bg-[#e7e2db]">
      {/* Background Stage */}
      <div className="relative min-h-[520px] sm:min-h-[600px] lg:min-h-[650px] flex items-center">
        {/* Background photograph */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={slide.image}
          src={slide.image}
          alt={slide.imageAlt}
          className="absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-700"
        />

        {/* Subtle editorial readability gradient on left so serif display copy stays razor sharp */}
        <div
          className={
            slide.darkOverlay
              ? "absolute inset-0 bg-gradient-to-r from-[#e7e2db]/96 via-[#e7e2db]/82 to-[#e7e2db]/20"
              : "absolute inset-0 bg-gradient-to-r from-[#e7e2db]/95 via-[#e7e2db]/65 to-transparent lg:via-transparent"
          }
        />

        {/* Faint Signature M Monogram Watermark (Slide 1 & 7 Motif) */}
        <MehrayaMonogram
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-10 h-80 w-auto text-[#13100c]/[0.04]"
        />

        {/* Foreground Content Grid */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1380px] items-center justify-between px-4 py-16 sm:px-6 lg:px-10">
          <div className="max-w-xl space-y-6">
            <p className="luxury-eyebrow text-[#6c6052]">{slide.eyebrow}</p>

            <h1 className="font-serif text-4xl font-normal uppercase leading-[1.08] tracking-[0.02em] text-[#13100c] sm:text-5xl lg:text-[58px]">
              {slide.headlineLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h1>

            <p className="max-w-md text-sm font-light leading-relaxed text-[#3e3327] sm:text-base">
              {slide.lead}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button asChild size="lg">
                <Link href={slide.ctaHref}>
                  {slide.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Link
                href="/about"
                className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#3e3327] underline-offset-8 hover:text-[#13100c] hover:underline"
              >
                Our Story
              </Link>
            </div>
          </div>

          {/* Slide 12 Vertical 01 / 03 Indicator & Circular Controls */}
          <div className="hidden md:flex flex-col items-center gap-5 text-[#13100c]">
            <span className="text-[11px] font-medium tracking-[0.2em] tabular-nums">
              {slide.index}{" "}
              <span className="text-[#6c6052]">/ 0{HERO_SLIDES.length}</span>
            </span>
            <div className="h-28 w-[1px] bg-[#6c6052]/50" />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous hero slide"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#6c6052]/60 bg-[#e7e2db]/75 text-[#13100c] backdrop-blur-xs transition-colors hover:border-[#13100c] hover:bg-[#13100c] hover:text-[#e7e2db] cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5 stroke-[1.5]" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next hero slide"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#6c6052]/60 bg-[#e7e2db]/75 text-[#13100c] backdrop-blur-xs transition-colors hover:border-[#13100c] hover:bg-[#13100c] hover:text-[#e7e2db] cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5 stroke-[1.5]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
