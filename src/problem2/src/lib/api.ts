import { parseTokens, snapshotTokens, type RawPriceEntry, type Token } from "./tokens";

const PRICES_URL = "https://interview.switcheo.com/prices.json";

/** Artificial latency so the skeleton state in the token list is visible. */
const FETCH_LATENCY_MS = 1400;

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch priced tokens from the Switcheo feed. Falls back to a bundled
 * snapshot when the network is unavailable so the demo keeps working.
 */
export async function fetchTokens(): Promise<Token[]> {
  const [raw] = await Promise.all([
    fetch(PRICES_URL, { cache: "no-store" }).catch(() => null),
    sleep(FETCH_LATENCY_MS),
  ]);
  if (!raw || !raw.ok) return snapshotTokens();
  const json: unknown = await raw.json().catch(() => null);
  if (!Array.isArray(json) || json.length === 0) return snapshotTokens();
  return parseTokens(json as RawPriceEntry[]);
}

export type TxStage = "submitting" | "broadcasting" | "confirming" | "confirmed";

export type SwapRequest = {
  from: Token;
  to: Token;
  amount: number;
  receiveAmount: number;
};

export type SwapResult = {
  txHash: string;
  from: Token;
  to: Token;
  amount: number;
  receiveAmount: number;
};

const STAGE_SCRIPT: { stage: TxStage; ms: number }[] = [
  { stage: "submitting", ms: 1100 },
  { stage: "broadcasting", ms: 1500 },
  { stage: "confirming", ms: 1700 },
];

/**
 * Simulated on-chain swap: walks through signing, broadcasting and
 * confirmation with delays, then resolves with a mock transaction hash.
 */
export async function submitSwap(
  request: SwapRequest,
  onStage: (stage: TxStage) => void,
): Promise<SwapResult> {
  for (const { stage, ms } of STAGE_SCRIPT) {
    onStage(stage);
    await sleep(ms);
  }
  onStage("confirmed");
  await sleep(350);
  return { txHash: randomTxHash(), ...request };
}

export function randomTxHash(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `0x${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export { snapshotTokens };
