"use client";

import { Minus, Plus, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Selector de cantidad (− 1 +). Con `allowRemove`, el botón "−" se convierte
 * en un ícono de papelera cuando la cantidad es 1.
 */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 20,
  allowRemove = false,
  size = "md",
  label = "Cantidad",
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  allowRemove?: boolean;
  size?: "sm" | "md";
  label?: string;
}) {
  const showTrash = allowRemove && value <= min;
  const buttonClass = cn(
    "flex items-center justify-center rounded-full text-stone-700 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:text-stone-300 disabled:hover:bg-transparent",
    size === "sm" ? "size-8" : "size-10",
  );
  const iconClass = size === "sm" ? "size-3.5" : "size-4";

  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-full border border-stone-200 bg-white"
    >
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value - 1)}
        disabled={!allowRemove && value <= min}
        aria-label={showTrash ? "Quitar del carrito" : "Disminuir cantidad"}
      >
        {showTrash ? <Trash2 className={iconClass} /> : <Minus className={iconClass} />}
      </button>
      <span
        className={cn(
          "min-w-6 text-center font-semibold tabular-nums",
          size === "sm" ? "text-sm" : "text-base",
        )}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Aumentar cantidad"
      >
        <Plus className={iconClass} />
      </button>
    </div>
  );
}
