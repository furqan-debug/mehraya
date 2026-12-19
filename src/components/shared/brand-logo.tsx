import Link from "next/link";
import type { BrandConfig } from "@/config/brand.config";
import { MehrayaMonogram, MehrayaWordmark } from "./mehraya-logo";
import { cn } from "@/lib/utils";

export function BrandLogo({
  brand,
  href = "/",
  compact = false,
  showDescriptor = false,
  className,
  wordmarkClassName,
}: {
  brand: Pick<BrandConfig, "name" | "logoUrl" | "logoMarkText"> & {
    descriptor?: string;
  };
  href?: string;
  compact?: boolean;
  showDescriptor?: boolean;
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={brand.name}
      className={cn(
        "inline-flex flex-col items-center justify-center text-current transition-opacity hover:opacity-80",
        className
      )}
    >
      {brand.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brand.logoUrl}
          alt={brand.name}
          className="h-8 w-auto object-contain"
        />
      ) : compact ? (
        <MehrayaMonogram className={cn("h-7 w-auto", wordmarkClassName)} />
      ) : (
        <>
          <MehrayaWordmark
            className={cn("h-7 sm:h-8 w-auto", wordmarkClassName)}
          />
          {showDescriptor && (
            <span className="mt-1 text-[9px] font-normal uppercase tracking-[0.34em] opacity-75">
              {brand.descriptor || "LUXURY HOME DÉCOR"}
            </span>
          )}
        </>
      )}
    </Link>
  );
}
