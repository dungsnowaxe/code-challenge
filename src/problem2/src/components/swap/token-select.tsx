import { useMemo, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { TokenIcon } from "@/components/swap/token-icon";
import { formatAmount, formatUsd } from "@/lib/format";
import type { Token } from "@/lib/tokens";

export function TokenSelect({
  value,
  tokens,
  loading = false,
  disabled,
  onSelect,
  align = "end",
}: {
  value?: string;
  tokens: Token[];
  loading?: boolean;
  disabled?: boolean;
  onSelect: (currency: string) => void;
  align?: "start" | "center" | "end";
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = tokens.find((t) => t.currency === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tokens;
    return tokens.filter(
      (t) => t.currency.toLowerCase().includes(q) || t.name.toLowerCase().includes(q),
    );
  }, [tokens, query]);

  const handleSelect = (currency: string) => {
    onSelect(currency);
    setQuery("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        render={
          <Button
            variant="ghost"
            className="glass-inset h-11 shrink-0 cursor-pointer gap-2 rounded-2xl px-3 font-medium hover:scale-[1.03] active:scale-95"
          />
        }
        aria-label="Select token"
      >
        {selected ? (
          <>
            <TokenIcon src={selected.iconUrl} symbol={selected.currency} size="md" />
            <span className="text-base">{selected.currency}</span>
          </>
        ) : (
          <span className="text-sm text-muted-foreground">{loading ? "Loading…" : "Select"}</span>
        )}
        <ChevronDown className="size-4 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent
        align={align}
        sideOffset={8}
        className="glass-menu w-80 gap-0 rounded-2xl p-3"
      >
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search token or name…"
            className="h-10 rounded-xl border-input bg-background/40 pr-3 pl-9"
          />
        </div>

        <div className="scroll-slim max-h-72 overflow-y-auto">
          {loading ? (
            <TokenListSkeleton />
          ) : filtered.length === 0 ? (
            <p className="px-2 py-8 text-center text-sm text-muted-foreground">
              No tokens match “{query}”.
            </p>
          ) : (
            filtered.map((token) => (
              <Button
                key={token.currency}
                variant="ghost"
                onClick={() => handleSelect(token.currency)}
                aria-pressed={token.currency === value}
                className="h-auto w-full cursor-pointer justify-start gap-3 rounded-xl p-2.5"
              >
                <TokenIcon src={token.iconUrl} symbol={token.currency} size="lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{token.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {token.currency}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-medium tabular-nums">
                    {formatAmount(token.balance)}
                  </span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {formatUsd(token.balance * token.price)}
                  </span>
                </span>
                {token.currency === value && <Check className="size-4 shrink-0 text-primary" />}
              </Button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TokenListSkeleton() {
  return (
    <div className="flex flex-col gap-1" aria-label="Loading tokens">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-2.5">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-14" />
          </div>
          <div className="space-y-1.5 text-right">
            <Skeleton className="ml-auto h-3.5 w-16" />
            <Skeleton className="ml-auto h-3 w-12" />
          </div>
        </div>
      ))}
    </div>
  );
}
