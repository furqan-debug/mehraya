import Link from "next/link";
import type { BrandConfig } from "@/config/brand.config";

export function BrandLogo({
  brand,
  href = "/",
  compact = false,
}: {
  brand: Pick<BrandConfig, "name" | "logoUrl" | "logoMarkText">;
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-80"
    >
      {brand.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brand.logoUrl}
          alt={brand.name}
          className="h-7 w-auto object-contain"
        />
      ) : (
        <>
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-[11px] font-semibold tracking-wider text-primary-foreground">
            {brand.logoMarkText}
          </span>
          {!compact && (
            <span className="text-sm font-semibold tracking-[0.14em] uppercase">
              {brand.name}
            </span>
          )}
        </>
      )}
    </Link>
  );
}
