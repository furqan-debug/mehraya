import { z } from "zod";

/**
 * Pakistani mobile number validation and E.164 normalization.
 *
 * Accepts:
 *  - 03001234567
 *  - 0300-1234567 / 0300 123 4567
 *  - +923001234567 / +92 300 1234567
 *  - 923001234567
 *  - 00923001234567
 *
 * Valid Pakistani mobile operator prefixes: 300–379 (Jazz, Telenor, Zong, Ufone, SCO, ONIC, etc.)
 * Normalizes to canonical E.164: `+923XXXXXXXXX`.
 */
const PK_MOBILE_CORE_REGEX = /^3[0-7]\d{8}$/;

export function normalizePakistaniPhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "").trim();
  if (!digits) return null;

  let core = "";
  if (digits.startsWith("+92")) {
    core = digits.slice(3);
  } else if (digits.startsWith("0092")) {
    core = digits.slice(4);
  } else if (digits.startsWith("92") && digits.length === 12) {
    core = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    core = digits.slice(1);
  } else if (digits.startsWith("3") && digits.length === 10) {
    core = digits;
  } else {
    return null;
  }

  if (!PK_MOBILE_CORE_REGEX.test(core)) {
    return null;
  }

  return `+92${core}`;
}

export function isValidPakistaniPhone(raw: string): boolean {
  return normalizePakistaniPhone(raw) !== null;
}

export function formatPakistaniPhone(
  e164OrRaw: string,
  style: "local" | "international" = "local"
): string {
  const normalized = normalizePakistaniPhone(e164OrRaw);
  if (!normalized) return e164OrRaw;
  const core = normalized.slice(3); // 3XXXXXXXXX
  if (style === "international") {
    return `+92 ${core.slice(0, 3)} ${core.slice(3)}`;
  }
  return `0${core.slice(0, 3)}-${core.slice(3)}`;
}

export const pakistaniPhoneSchema = z
  .string()
  .trim()
  .min(10, "Enter a valid Pakistani mobile number (e.g. 0300-1234567)")
  .refine(isValidPakistaniPhone, {
    message: "Enter a valid Pakistani mobile number (03XX-XXXXXXX or +92 3XX XXXXXXX)",
  })
  .transform((val) => normalizePakistaniPhone(val)!);
