import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const VARIANTS = {
  neutral: "bg-stone-100 text-stone-700",
  brand: "bg-brand-100 text-brand-800",
  basil: "bg-basil-100 text-basil-700",
  cheese: "bg-cheese-200 text-cheese-700",
  dark: "bg-stone-900/80 text-white",
  outline: "border border-stone-300 text-stone-600",
} as const;

export type BadgeVariant = keyof typeof VARIANTS;

export function Badge({
  variant = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
