import { PRICES_SNAPSHOT } from "./prices-snapshot";

export type RawPriceEntry = {
  currency: string;
  date: string;
  price: number;
};

export type Token = {
  currency: string;
  name: string;
  /** USD price of one unit. */
  price: number;
  iconUrl: string;
  /** Mock wallet balance in token units. */
  balance: number;
};

const TOKEN_NAMES: Record<string, string> = {
  ATOM: "Cosmos Hub",
  BLUR: "Blur",
  bNEO: "Bridged NEO",
  BUSD: "Binance USD",
  EVMOS: "Evmos",
  ETH: "Ethereum",
  GMX: "GMX",
  IBCX: "IBC Index",
  IRIS: "IRISnet",
  KUJI: "Kujira",
  LSI: "Lumen Swap Index",
  LUNA: "Terra",
  ampLUNA: "Amplified LUNA",
  OKB: "OKB",
  OKT: "OKC Token",
  OSMO: "Osmosis",
  RATOM: "Reward ATOM",
  STEVMOS: "Staked EVMOS",
  STLUNA: "Staked LUNA",
  STATOM: "Staked ATOM",
  STRD: "Stride",
  STOSMO: "Staked OSMO",
  SWTH: "Switcheo Token",
  USC: "USC",
  USD: "US Dollar",
  USDC: "USD Coin",
  axlUSDC: "Axelar USDC",
  rSWTH: "Reward SWTH",
  WBTC: "Wrapped Bitcoin",
  wstETH: "Wrapped stETH",
  YieldUSD: "Yield USD",
  ZIL: "Zilliqa",
};

export function tokenIconUrl(currency: string): string {
  return `https://raw.githubusercontent.com/Switcheo/token-icons/main/tokens/${encodeURIComponent(currency)}.svg`;
}

/**
 * Deterministic pseudo-random mock balance: hash the symbol into a
 * notional between ~\$500 and ~\$30k, then convert through the price.
 */
function mockBalance(currency: string, price: number): number {
  let h = 2166136261;
  for (const ch of currency) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  const notionalUsd = 500 + (h % 29500);
  return notionalUsd / price;
}

/**
 * Deduplicate by currency (latest date wins), drop entries without a
 * usable price, and attach display metadata + mock balances.
 */
export function parseTokens(entries: RawPriceEntry[]): Token[] {
  const latest = new Map<string, RawPriceEntry>();
  for (const entry of entries) {
    if (!Number.isFinite(entry.price) || entry.price <= 0) continue;
    const prev = latest.get(entry.currency);
    if (!prev || new Date(entry.date) >= new Date(prev.date)) {
      latest.set(entry.currency, entry);
    }
  }

  return [...latest.values()]
    .map((entry) => ({
      currency: entry.currency,
      name: TOKEN_NAMES[entry.currency] ?? entry.currency,
      price: entry.price,
      iconUrl: tokenIconUrl(entry.currency),
      balance: mockBalance(entry.currency, entry.price),
    }))
    .sort((a, b) => b.balance * b.price - a.balance * a.price);
}

/** Offline fallback so the form still works without network access. */
export function snapshotTokens(): Token[] {
  return parseTokens(PRICES_SNAPSHOT);
}
