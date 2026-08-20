import { useEffect } from "react";
import { motion, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Animates a numeric value with a spring, rendering through `format`
 * so significant digits stay appropriate for the token's magnitude.
 */
export function NumberTicker({
  value,
  format,
  className,
}: {
  value: number;
  format: (value: number) => string;
  className?: string;
}) {
  const spring = useSpring(value, {
    damping: 28,
    stiffness: 150,
    mass: 0.9,
  });
  const text = useTransform(spring, (v) => format(Math.max(v, 0)));

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return <motion.span className={cn("tabular-nums", className)}>{text}</motion.span>;
}
