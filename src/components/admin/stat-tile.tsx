import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Indicador del dashboard: etiqueta, valor y, opcionalmente, la variación
 * frente a un período anterior (con flecha y signo, no solo color).
 */
export function StatTile({
  label,
  value,
  current,
  previous,
  comparisonLabel = "vs. ayer",
  footer,
}: {
  label: string;
  value: string;
  current?: number;
  previous?: number;
  comparisonLabel?: string;
  footer?: ReactNode;
}) {
  let delta: ReactNode = null;
  if (current !== undefined && previous !== undefined) {
    if (previous === 0) {
      delta = (
        <span className="text-stone-500">{current > 0 ? `Sin datos ${comparisonLabel}` : "—"}</span>
      );
    } else {
      const change = Math.round(((current - previous) / previous) * 100);
      const Icon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : Minus;
      delta = (
        <span
          className={cn(
            "inline-flex items-center gap-0.5 font-semibold",
            change > 0 && "text-basil-700",
            change < 0 && "text-red-700",
            change === 0 && "text-stone-500",
          )}
        >
          <Icon className="size-4" aria-hidden />
          {change > 0 ? "+" : ""}
          {change}% <span className="font-normal text-stone-500">{comparisonLabel}</span>
        </span>
      );
    }
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
      <p className="text-sm font-medium text-stone-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
      {(delta || footer) && <div className="mt-2 text-sm">{delta ?? footer}</div>}
    </div>
  );
}
