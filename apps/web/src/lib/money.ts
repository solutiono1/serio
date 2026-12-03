/**
 * Money is shannons end to end (integer minor units, 1 CKB = 100,000,000).
 * Conversion happens here and nowhere else — never in a component.
 */

const SHANNONS_PER_CKB = 100_000_000n;

/** "400000000" → "4.00" */
export function formatCkb(shannons: string, decimals = 2): string {
  let value: bigint;
  try {
    value = BigInt(shannons);
  } catch {
    return "—";
  }
  const whole = value / SHANNONS_PER_CKB;
  const fraction = value % SHANNONS_PER_CKB;
  const fractionStr = fraction.toString().padStart(8, "0").slice(0, decimals);
  const wholeStr = whole.toLocaleString("en-US");
  return decimals > 0 ? `${wholeStr}.${fractionStr}` : wholeStr;
}

/** "4" or "4.5" (CKB, as typed) → "450000000" shannons. Throws on nonsense. */
export function toShannons(ckb: string): string {
  const trimmed = ckb.trim();
  if (!/^\d+(\.\d{1,8})?$/.test(trimmed)) {
    throw new Error("Enter an amount in CKB, up to 8 decimal places.");
  }
  const [whole, fraction = ""] = trimmed.split(".");
  const padded = fraction.padEnd(8, "0");
  return (BigInt(whole) * SHANNONS_PER_CKB + BigInt(padded)).toString();
}

export function sumShannons(values: string[]): string {
  return values.reduce((total, value) => {
    try {
      return total + BigInt(value);
    } catch {
      return total;
    }
  }, 0n).toString();
}
