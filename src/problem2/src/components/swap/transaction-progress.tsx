import { useEffect, useState } from "react";
import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import { ArrowRight, Check, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SwapSummary, TxState } from "@/hooks/use-swap-form";
import type { TxStage } from "@/lib/api";
import { decimalsFor, formatAmount, truncateHash } from "@/lib/format";
import { cn } from "@/lib/utils";

const STAGES: { stage: TxStage; label: string }[] = [
  { stage: "submitting", label: "Signing & submitting" },
  { stage: "broadcasting", label: "Broadcasting to the network" },
  { stage: "confirming", label: "Waiting for confirmations" },
  { stage: "confirmed", label: "Confirmed" },
];

/** Progress % the bar springs to for each stage. */
const STAGE_TARGET: Record<TxStage, number> = {
  submitting: 24,
  broadcasting: 52,
  confirming: 82,
  confirmed: 100,
};

function stageIndex(stage: TxStage): number {
  return STAGES.findIndex((s) => s.stage === stage);
}

/** Spring-animated progress bar — the "tick" eases between stages. */
function ProgressBar({ target }: { target: number }) {
  const spring = useSpring(0, { stiffness: 90, damping: 22, mass: 0.9 });
  const width = useTransform(spring, (v) => `${v}%`);

  useEffect(() => {
    spring.set(target);
  }, [spring, target]);

  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <motion.div
        style={{ width }}
        className="h-full rounded-full bg-gradient-to-r from-primary via-primary to-aurora-2"
      />
    </div>
  );
}

function CopyHash({ txHash }: { txHash: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(txHash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable — ignore
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy transaction hash"
      className="group inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background/40 px-2.5 py-1.5 font-mono text-xs text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
    >
      <span>{truncateHash(txHash)}</span>
      {copied ? (
        <Check className="size-3.5 text-success" />
      ) : (
        <Copy className="size-3.5 opacity-60 transition-opacity group-hover:opacity-100" />
      )}
    </button>
  );
}

/**
 * Inline overlay covering the swap card while a swap is in flight.
 * Walks through the four stages with a spring bar, then shows the
 * confirmed summary with a copyable tx hash and a "Swap again" reset.
 */
export function TransactionProgress({
  tx,
  swap,
  onReset,
}: {
  tx: Exclude<TxState, { status: "idle" }>;
  swap: SwapSummary;
  onReset: () => void;
}) {
  const { from, to, amount, receiveAmount } = swap;
  const confirmed = tx.status === "confirmed";
  const current = stageIndex(tx.stage);
  const target = STAGE_TARGET[tx.stage];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 rounded-[28px] border border-glass-border bg-background/75 p-6 text-center backdrop-blur-2xl"
    >
      {/* Success checkmark */}
      <div className="relative flex size-14 items-center justify-center">
        <AnimatePresence>
          {confirmed ? (
            <motion.div
              key="check"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 15 }}
              className="flex size-14 items-center justify-center rounded-full bg-success/15"
            >
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.08 }}
              >
                <Check className="size-7 text-success" strokeWidth={3} />
              </motion.span>
            </motion.div>
          ) : (
            <motion.div
              key="spinner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex size-14 items-center justify-center rounded-full bg-primary/10"
            >
              <Loader2 className="size-6 animate-spin text-primary" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex w-full flex-col gap-3">
        {/* Stage labels */}
        <ol className="flex flex-col gap-2">
          {STAGES.map((s, i) => {
            const done = i < current || (confirmed && i === current);
            const active = i === current;
            return (
              <motion.li
                key={s.stage}
                animate={{ opacity: active ? 1 : done ? 0.75 : 0.42, x: active ? 6 : 0 }}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className={cn("flex items-center gap-2", active && "font-medium")}>
                  <span
                    className={cn(
                      "flex size-4 items-center justify-center rounded-full border",
                      done ? "border-success/50" : "border-border",
                    )}
                  >
                    {done && <Check className="size-2.5 text-success" strokeWidth={3} />}
                  </span>
                  {s.label}
                </span>
                {active && !confirmed && (
                  <span className="text-xs text-muted-foreground">{Math.round(target)}%</span>
                )}
              </motion.li>
            );
          })}
        </ol>

        <ProgressBar target={target} />
      </div>

      {confirmed && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.3 }}
          className="flex w-full flex-col items-center gap-3"
        >
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-sm">
            <span className="font-medium tabular-nums">
              {formatAmount(amount)} {from.currency}
            </span>
            <ArrowRight className="size-3.5 text-muted-foreground" />
            <span className="font-medium tabular-nums">
              {formatAmount(receiveAmount, decimalsFor(receiveAmount))} {to.currency}
            </span>
          </p>
          <CopyHash txHash={tx.status === "confirmed" ? tx.txHash : ""} />
          <Button
            type="button"
            variant="default"
            onClick={onReset}
            className="mt-1 h-11 w-full cursor-pointer rounded-2xl font-semibold"
          >
            Swap again
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
