/**
 * Exact integer PKR currency utilities.
 *
 * All monetary amounts are persisted as integer paisas (1 PKR = 100 paisas)
 * in PostgreSQL `bigint` columns to avoid IEEE-754 floating-point drift.
 */

export const PAISAS_PER_PKR = 100;

export function pkrToPaisas(pkr: number): number {
  if (!Number.isFinite(pkr)) {
    throw new Error("Invalid PKR amount");
  }
  return Math.round(pkr * PAISAS_PER_PKR);
}

export function paisasToPkr(paisas: number): number {
  return paisas / PAISAS_PER_PKR;
}

export function parsePKRInput(input: string | number): number {
  if (typeof input === "number") {
    return pkrToPaisas(input);
  }
  const cleaned = input.replace(/[^0-9.-]/g, "").trim();
  const parsed = Number(cleaned);
  if (!cleaned || !Number.isFinite(parsed) || parsed < 0) {
    throw new Error("Invalid PKR currency value");
  }
  return pkrToPaisas(parsed);
}

export interface FormatPKROptions {
  showDecimals?: boolean;
  prefix?: "Rs." | "PKR";
}

export function formatPKR(
  paisas: number | bigint | null | undefined,
  options: FormatPKROptions = {}
): string {
  const { showDecimals = false, prefix = "Rs." } = options;
  const numeric = typeof paisas === "bigint" ? Number(paisas) : (paisas ?? 0);
  const amount = numeric / PAISAS_PER_PKR;
  const hasFraction = numeric % PAISAS_PER_PKR !== 0;

  const formatted = new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: showDecimals || hasFraction ? 2 : 0,
    maximumFractionDigits: showDecimals || hasFraction ? 2 : 0,
  }).format(amount);

  return `${prefix} ${formatted}`;
}
