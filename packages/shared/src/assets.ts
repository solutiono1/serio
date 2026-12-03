/**
 * Asset registry.
 *
 * Fiber invoices are denominated in a network currency (`Fibt` on testnet) plus an optional UDT
 * type script. Serio exposes assets by symbol: CKB is the native asset (no UDT), RUSD is the
 * testnet stablecoin defined below. Amounts are always integer base units (8 decimals), which is
 * the same unit Fiber uses for both CKB and sUDT invoices.
 */

export type UdtScript = {
  code_hash: string;
  hash_type: string;
  args: string;
};

export type Asset = {
  symbol: string;
  name: string;
  decimals: number;
  /** Present for UDT assets; absent for the native asset. */
  udt?: UdtScript;
};

/** RUSD on CKB testnet, as published in the Fiber node `udt_whitelist`. */
export const RUSD_TESTNET: UdtScript = {
  code_hash:
    "0x1142755a044bf2ee358cba9f2da187ce928c91cd4dc8692ded0337efa677d21a",
  hash_type: "type",
  args: "0x878fcc6f1f08d48e87bb1c3b3d5083f23f8a39c5d5c764f253b55b998526439b",
};

export const ASSETS: Record<string, Asset> = {
  CKB: { symbol: "CKB", name: "CKByte", decimals: 8 },
  RUSD: {
    symbol: "RUSD",
    name: "RUSD stablecoin",
    decimals: 8,
    udt: RUSD_TESTNET,
  },
};

export const ASSET_SYMBOLS = Object.keys(ASSETS);

export function isAsset(symbol: string): boolean {
  return Object.prototype.hasOwnProperty.call(ASSETS, symbol);
}

export function assetFor(symbol: string): Asset {
  const asset = ASSETS[symbol];
  if (!asset) throw new Error(`unknown asset ${symbol}`);
  return asset;
}

/** `1200000000` → `"12.00"`; display only, never used for signed payloads. */
export function formatUnits(
  amount: string | bigint,
  decimals = 8,
  places = 2,
): string {
  const value = BigInt(amount);
  const scale = 10n ** BigInt(decimals);
  const whole = value / scale;
  const fraction = (value % scale).toString().padStart(decimals, "0");
  const shown = places <= 0 ? "" : `.${fraction.slice(0, places)}`;
  return `${whole}${shown}`;
}

/** `"12.5"` → `1250000000n` for 8 decimals. Throws on malformed input. */
export function parseUnits(value: string, decimals = 8): bigint {
  const match = /^(\d+)(?:\.(\d{1,8}))?$/.exec(value.trim());
  if (!match) throw new Error(`invalid amount ${value}`);
  const [, whole, fraction = ""] = match;
  return BigInt(whole) * 10n ** BigInt(decimals) +
    BigInt(fraction.padEnd(decimals, "0"));
}
