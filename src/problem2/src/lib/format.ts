const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/**
 * Format a token amount for display. Decimal-based and FLOORED (never shows
 * more than you hold) so the value matches a MAX-filled input exactly.
 * Dust below 1e-9 renders as 0 so float residue never shows as exponential.
 */
export function formatAmount(value: number, maxDecimals = 6): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs < 1e-9) return "0";
  if (abs >= 1e12) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
  const decimals = abs >= 1000 ? Math.min(maxDecimals, 6) : Math.min(maxDecimals, 8);
  const factor = 10 ** decimals;
  const floored = Math.floor(abs * factor) / factor;
  return (value < 0 ? -floored : floored).toLocaleString("en-US", {
    maximumFractionDigits: decimals,
  });
}

/** Decimals to render for a receive amount so small tokens stay readable. */
export function decimalsFor(value: number): number {
  const abs = Math.abs(value);
  if (abs === 0) return 2;
  if (abs >= 1000) return 2;
  if (abs >= 1) return 4;
  if (abs >= 0.001) return 6;
  return 8;
}

export function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value !== 0 && Math.abs(value) < 0.01) return `<$0.01`;
  return usdFormatter.format(value);
}

export function truncateHash(hash: string, head = 10, tail = 8): string {
  if (hash.length <= head + tail + 1) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}
