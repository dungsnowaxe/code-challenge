import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const FALLBACK_COLORS = [
  "bg-orange-500",
  "bg-amber-500",
  "bg-[#e96b43]",
  "bg-[#c97050]",
  "bg-[#d98a3b]",
  "bg-[#b95b42]",
] as const;

const SIZES = {
  sm: { box: "size-5", text: "text-[9px]" },
  md: { box: "size-7", text: "text-[11px]" },
  lg: { box: "size-9", text: "text-[13px]" },
} as const;

function colorFor(symbol: string): string {
  let hash = 0;
  for (const ch of symbol) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

/**
 * Token logo from the Switcheo token-icons repository (shadcn Avatar).
 * The fallback disc is inset to ~86% so its optical size matches token
 * SVGs, which carry internal padding — this keeps the layout steady when
 * switching between tokens with and without logos.
 */
export function TokenIcon({
  src,
  symbol,
  size = "md",
}: {
  src: string;
  symbol: string;
  size?: keyof typeof SIZES;
}) {
  const s = SIZES[size];
  return (
    <Avatar className={s.box}>
      <AvatarImage src={src} alt={`${symbol} token`} />
      <AvatarFallback
        className={cn(
          "absolute inset-0 m-auto flex size-[86%] items-center justify-center rounded-full font-semibold text-white",
          s.text,
          colorFor(symbol),
        )}
      >
        {symbol.slice(0, 1).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}
