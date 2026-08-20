import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { fetchTokens, submitSwap, type TxStage } from "@/lib/api";
import { formatAmount } from "@/lib/format";
import type { Token } from "@/lib/tokens";

export type SwapFormValues = {
  fromCurrency: string;
  toCurrency: string;
  amount: string;
};

/** Live transaction state driving the inline progress overlay. */
export type TxState =
  | { status: "idle" }
  | { status: "running"; stage: TxStage }
  | { status: "confirmed"; stage: "confirmed"; txHash: string };

export type SwapSummary = {
  from: Token;
  to: Token;
  amount: number;
  receiveAmount: number;
};

const AMOUNT_RE = /^\d*\.?\d*$/;

function decimalPlaces(value: string): number {
  const dot = value.indexOf(".");
  return dot === -1 ? 0 : value.length - dot - 1;
}

/** Keep only digits and a single dot so the field behaves like a decimal input. */
export function sanitizeAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, "");
  const parts = cleaned.split(".");
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned;
}

/** MAX keeps 6 decimals so the input matches the displayed balance exactly. */
function floorTo6(value: number): number {
  return Math.floor(value * 1e6) / 1e6;
}

/** Kill float residue: dust below 1e-6 becomes exactly 0. */
function clampBalance(value: number): number {
  if (Math.abs(value) < 1e-6) return 0;
  return Math.round(value * 1e8) / 1e8;
}

/**
 * Builds the zod schema against the current balances so the
 * insufficient-balance rule always validates against fresh state.
 */
function buildSchema(balances: Record<string, number>) {
  return z
    .object({
      fromCurrency: z.string().min(1, "Select a token to pay with"),
      toCurrency: z.string().min(1, "Select a token to receive"),
      amount: z
        .string()
        .min(1, "Enter an amount")
        .refine((v) => AMOUNT_RE.test(v) && v !== ".", "Enter a valid number")
        .refine((v) => Number(v) > 0, "Amount must be greater than zero")
        .refine((v) => decimalPlaces(v) <= 8, "Too many decimal places (max 8)"),
    })
    .superRefine((values, ctx) => {
      if (values.fromCurrency && values.toCurrency && values.fromCurrency === values.toCurrency) {
        ctx.addIssue({
          code: "custom",
          path: ["toCurrency"],
          message: "Pick a different token to receive",
        });
      }
      const balance = balances[values.fromCurrency];
      const amount = Number(values.amount);
      if (
        values.fromCurrency &&
        balance !== undefined &&
        Number.isFinite(amount) &&
        amount > balance
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["amount"],
          message: `Insufficient balance — you hold ${formatAmount(balance)} ${values.fromCurrency}`,
        });
      }
    });
}

export function useSwapForm() {
  const [tokens, setTokens] = useState<Token[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [balanceOverrides, setBalanceOverrides] = useState<Record<string, number>>({});
  const [tx, setTx] = useState<TxState>({ status: "idle" });
  const [lastSwap, setLastSwap] = useState<SwapSummary | null>(null);

  const submitting = tx.status === "running";
  const txLocked = tx.status !== "idle";

  const balanceMap = useMemo(
    () =>
      Object.fromEntries(
        (tokens ?? []).map((t) => [t.currency, balanceOverrides[t.currency] ?? t.balance]),
      ),
    [tokens, balanceOverrides],
  );

  const schema = useMemo(() => buildSchema(balanceMap), [balanceMap]);

  const form = useForm<SwapFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fromCurrency: "", toCurrency: "", amount: "" },
    mode: "onChange",
  });

  const tokenByCurrency = useCallback(
    (currency?: string) => (currency ? tokens?.find((t) => t.currency === currency) : undefined),
    [tokens],
  );

  const balanceOf = useCallback(
    (currency?: string) => (currency ? balanceMap[currency] : undefined),
    [balanceMap],
  );

  const load = useCallback(
    async (initial: boolean) => {
      if (initial) setLoading(true);
      else setRefreshing(true);
      try {
        const list = await fetchTokens();
        setTokens(list);
        setUpdatedAt(new Date());
        if (initial && list.length >= 2) {
          form.setValue("fromCurrency", list[0].currency);
          form.setValue("toCurrency", list[1].currency);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [form],
  );

  useEffect(() => {
    void load(true);
  }, [load]);

  const [fromCurrency, toCurrency, amount] = form.watch(["fromCurrency", "toCurrency", "amount"]);

  const fromToken = tokenByCurrency(fromCurrency);
  const toToken = tokenByCurrency(toCurrency);
  const amountNum = amount === "" || amount === "." ? NaN : Number(amount);
  const rate = fromToken && toToken && toToken.price > 0 ? fromToken.price / toToken.price : null;
  const receiveAmount =
    rate !== null && Number.isFinite(amountNum) && amountNum > 0 ? amountNum * rate : 0;
  const usdValue =
    fromToken && Number.isFinite(amountNum) && amountNum > 0 ? amountNum * fromToken.price : 0;

  /** Selecting a token already used on the other side flips both sides. */
  const selectToken = useCallback(
    (side: "from" | "to", currency: string) => {
      const sideKey = side === "from" ? "fromCurrency" : "toCurrency";
      const otherKey = side === "from" ? "toCurrency" : "fromCurrency";
      const { getValues, setValue } = form;
      if (getValues(otherKey) === currency) {
        setValue(otherKey, getValues(sideKey), { shouldValidate: true });
      }
      setValue(sideKey, currency, { shouldValidate: true });
    },
    [form],
  );

  const switchDirection = useCallback(() => {
    const { fromCurrency: from, toCurrency: to } = form.getValues();
    form.setValue("fromCurrency", to, { shouldValidate: true });
    form.setValue("toCurrency", from, { shouldValidate: true });
  }, [form]);

  const setMax = useCallback(() => {
    const balance = balanceOf(fromCurrency);
    if (balance !== undefined && balance > 0) {
      form.setValue("amount", String(floorTo6(balance)), {
        shouldValidate: true,
      });
    }
  }, [form, balanceOf, fromCurrency]);

  const onSubmit = form.handleSubmit(async (values) => {
    const from = tokenByCurrency(values.fromCurrency);
    const to = tokenByCurrency(values.toCurrency);
    const amt = Number(values.amount);
    if (!from || !to || !rate || !Number.isFinite(amt) || amt <= 0) return;

    const swap: SwapSummary = { from, to, amount: amt, receiveAmount: amt * rate };
    setLastSwap(swap);
    setTx({ status: "running", stage: "submitting" });
    try {
      const result = await submitSwap(
        { from, to, amount: amt, receiveAmount: amt * rate },
        (stage) => setTx({ status: "running", stage }),
      );

      // Deduct locally on confirmation.
      setBalanceOverrides((prev) => ({
        ...prev,
        [from.currency]: clampBalance((balanceOf(from.currency) ?? from.balance) - amt),
        [to.currency]: clampBalance((balanceOf(to.currency) ?? to.balance) + amt * rate),
      }));
      form.setValue("amount", "", { shouldValidate: true });
      setTx({ status: "confirmed", stage: "confirmed", txHash: result.txHash });
    } catch {
      setTx({ status: "idle" });
    }
  });

  const resetSwap = useCallback(() => {
    setTx({ status: "idle" });
    setLastSwap(null);
    form.setValue("amount", "", { shouldValidate: true });
  }, [form]);

  const refresh = useCallback(() => void load(false), [load]);

  return {
    form,
    tokens,
    loading,
    refreshing,
    updatedAt,
    fromToken,
    toToken,
    amount,
    receiveAmount,
    rate,
    usdValue,
    balanceOf,
    selectToken,
    switchDirection,
    setMax,
    onSubmit,
    submitting,
    txLocked,
    tx,
    lastSwap,
    resetSwap,
    refresh,
  };
}
