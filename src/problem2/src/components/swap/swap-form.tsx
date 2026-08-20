import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownUp, Loader2, RefreshCw, Wallet } from "lucide-react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { BorderBeam } from "@/components/ui/border-beam";
import { NumberTicker } from "@/components/swap/number-ticker";
import { TokenSelect } from "@/components/swap/token-select";
import { TransactionProgress } from "@/components/swap/transaction-progress";
import { sanitizeAmountInput, useSwapForm } from "@/hooks/use-swap-form";
import { decimalsFor, formatAmount, formatUsd } from "@/lib/format";

export function SwapForm() {
  const swap = useSwapForm();
  const {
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
  } = swap;

  const [switchCount, setSwitchCount] = useState(0);
  const amountError = form.formState.errors.amount?.message;
  const toError = form.formState.errors.toCurrency?.message;
  const fromBalance = balanceOf(fromToken?.currency);
  const toBalance = balanceOf(toToken?.currency);
  const amountNum = amount === "" || amount === "." ? NaN : Number(amount);

  let buttonLabel = "Confirm swap";
  let buttonDisabled = false;
  if (loading) {
    buttonLabel = "Loading tokens…";
    buttonDisabled = true;
  } else if (!fromToken || !toToken) {
    buttonLabel = "Select tokens";
    buttonDisabled = true;
  } else if (!Number.isFinite(amountNum) || amountNum <= 0) {
    buttonLabel = "Enter an amount";
    buttonDisabled = true;
  } else if (fromBalance !== undefined && amountNum > fromBalance) {
    buttonLabel = `Insufficient ${fromToken.currency} balance`;
    buttonDisabled = true;
  }
  buttonDisabled = buttonDisabled || txLocked;

  return (
    <section
      className="glass relative w-full overflow-hidden rounded-[28px] p-5"
      onPointerMove={(e) => {
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--glass-mx", `${e.clientX - rect.left}px`);
        el.style.setProperty("--glass-my", `${e.clientY - rect.top}px`);
      }}
    >
      <BorderBeam size={240} duration={7} />

      <header className="relative mb-4 flex items-end justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Swap</h2>
          <p className="text-sm text-muted-foreground">Trade instantly — zero slippage</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={refresh}
          disabled={loading || refreshing || txLocked}
          aria-label="Refresh prices"
          title={updatedAt ? `Updated ${updatedAt.toLocaleTimeString()}` : "Refresh prices"}
          className="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
        >
          <RefreshCw className={refreshing ? "animate-spin" : undefined} />
          {updatedAt && updatedAt.toLocaleTimeString()}
        </Button>
      </header>

      <form onSubmit={onSubmit} noValidate>
        <div className="flex flex-col gap-3">
          {/* Pay panel */}
          <div className="glass-inset flex flex-col gap-2 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted-foreground">You pay</span>
              <TokenSelect
                value={fromToken?.currency}
                tokens={tokens ?? []}
                loading={loading}
                disabled={txLocked}
                onSelect={(c) => selectToken("from", c)}
              />
            </div>
            <Controller
              control={form.control}
              name="amount"
              render={({ field }) => (
                <input
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(sanitizeAmountInput(e.target.value))}
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="0.0"
                  disabled={txLocked}
                  aria-invalid={amountError ? true : undefined}
                  className="w-full min-w-0 bg-transparent text-4xl font-semibold tracking-tight tabular-nums outline-none placeholder:text-muted-foreground/40 disabled:opacity-60"
                />
              )}
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              {loading ? (
                <span className="h-3.5 w-10 animate-pulse rounded bg-muted" />
              ) : (
                <span>{usdValue > 0 ? `≈ ${formatUsd(usdValue)}` : "—"}</span>
              )}
              {loading ? (
                <span className="h-3.5 w-28 animate-pulse rounded bg-muted" />
              ) : (
                <span className="flex items-center gap-1.5">
                  <Wallet className="size-3" />
                  {fromBalance !== undefined
                    ? `${formatAmount(fromBalance)} ${fromToken?.currency}`
                    : "—"}
                  {fromBalance !== undefined && fromBalance > 0 && (
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={setMax}
                      disabled={txLocked}
                      className="cursor-pointer font-semibold text-primary"
                    >
                      MAX
                    </Button>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Direction switch */}
          <div className="relative z-10 flex h-0 items-center justify-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                switchDirection();
                setSwitchCount((c) => c + 1);
              }}
              disabled={loading || txLocked}
              aria-label="Switch swap direction"
              className="glass size-11 cursor-pointer rounded-full border-2 border-background text-primary"
            >
              <motion.span
                className="flex"
                animate={{ rotate: switchCount * 180 }}
                transition={{ type: "spring", damping: 16, stiffness: 220 }}
              >
                <ArrowDownUp className="size-4.5" />
              </motion.span>
            </Button>
          </div>

          {/* Receive panel */}
          <div className="glass-inset flex flex-col gap-2 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted-foreground">You receive</span>
              <TokenSelect
                value={toToken?.currency}
                tokens={tokens ?? []}
                loading={loading}
                disabled={txLocked}
                onSelect={(c) => selectToken("to", c)}
              />
            </div>
            <div className="text-4xl font-semibold tracking-tight tabular-nums">
              {loading ? (
                <span className="block h-10 w-32 animate-pulse rounded-xl bg-muted" />
              ) : receiveAmount > 0 && rate !== null ? (
                <NumberTicker
                  value={receiveAmount}
                  format={(v) => formatAmount(v, decimalsFor(v))}
                />
              ) : (
                <span className="text-muted-foreground/40">0.0</span>
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              {loading ? (
                <span className="h-3.5 w-24 animate-pulse rounded bg-muted" />
              ) : (
                <span>{toToken ? `1 ${toToken.currency} = ${formatUsd(toToken.price)}` : "—"}</span>
              )}
              {loading ? (
                <span className="h-3.5 w-24 animate-pulse rounded bg-muted" />
              ) : (
                <span className="flex items-center gap-1.5">
                  <Wallet className="size-3" />
                  {toBalance !== undefined && toToken
                    ? `${formatAmount(toBalance)} ${toToken.currency}`
                    : "—"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Validation messages */}
        {amountError && !txLocked && (
          <p className="pt-2 text-sm text-destructive" role="alert">
            {amountError}
          </p>
        )}
        {toError && !txLocked && (
          <p className="pt-2 text-sm text-destructive" role="alert">
            {toError}
          </p>
        )}

        {/* Rate line */}
        {loading ? (
          <div className="px-1 py-2.5">
            <span className="block h-3.5 w-44 animate-pulse rounded bg-muted" />
          </div>
        ) : fromToken && toToken && rate !== null ? (
          <p className="px-1 py-2.5 text-xs text-muted-foreground">
            1 {fromToken.currency} ≈{" "}
            <span className="font-medium text-foreground/80">
              {formatAmount(rate, 6)} {toToken.currency}
            </span>
          </p>
        ) : null}

        {/* Submit button — stays in place, shows a loading state during the tx */}
        <Button
          type="submit"
          disabled={buttonDisabled || submitting}
          className="h-12 w-full cursor-pointer rounded-2xl text-[0.95rem] font-semibold shadow-lg shadow-primary/20"
        >
          {submitting && <Loader2 className="animate-spin" />}
          {submitting ? "Swapping…" : buttonLabel}
        </Button>
      </form>

      <AnimatePresence>
        {tx.status !== "idle" && lastSwap && (
          <TransactionProgress key="tx-overlay" tx={tx} swap={lastSwap} onReset={resetSwap} />
        )}
      </AnimatePresence>
    </section>
  );
}
