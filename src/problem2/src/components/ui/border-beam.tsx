import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * A thin beam of light that travels around the panel's hairline border.
 * Adapted from the magic-ui pattern: a rotated conic-gradient segment is
 * offset around the border rect, masked to the 1px border ring.
 *
 * Colors come from the theme via `--beam-from` / `--beam-to` so the beam
 * shifts hue along with the aurora.
 */
export function BorderBeam({
  className,
  size = 220,
  duration = 8,
  anchor = 90,
  borderWidth = 1,
  delay = 0,
  colorFrom = "var(--beam-from, oklch(0.7 0.15 190))",
  colorTo = "var(--beam-to, oklch(0.7 0.18 300))",
}: {
  className?: string;
  size?: number;
  duration?: number;
  anchor?: number;
  borderWidth?: number;
  delay?: number;
  colorFrom?: string;
  colorTo?: string;
}) {
  return (
    <div
      style={
        {
          "--size": size,
          "--duration": `${duration}s`,
          "--anchor": anchor,
          "--border-width": borderWidth,
          "--delay": `-${delay}s`,
          "--color-from": colorFrom,
          "--color-to": colorTo,
        } as CSSProperties
      }
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] [border:calc(var(--border-width)*1px)_solid_transparent]",
        "![mask-clip:padding-box,border-box] ![mask-composite:intersect] [mask:linear-gradient(transparent,transparent),linear-gradient(white,white)]",
        "after:absolute after:aspect-square after:w-[calc(var(--size)*1px)] after:animate-border-beam after:[animation-delay:var(--delay)] after:[background:linear-gradient(to_left,var(--color-from),var(--color-to),transparent)] after:[offset-anchor:calc(var(--anchor)*1%)_50%] after:[offset-path:rect(0_auto_auto_0_round_calc(var(--size)*1px))]",
        className,
      )}
    />
  );
}
