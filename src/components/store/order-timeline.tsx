import { Check, X } from "lucide-react";

import { LocalTime } from "@/components/local-time";
import {
  getStatusFlow,
  ORDER_STATUS_LABELS,
  type OrderStatusValue,
  type OrderTypeValue,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";

/** Línea de tiempo con los pasos del pedido y la hora de cada cambio de estado. */
export function OrderTimeline({
  type,
  status,
  events,
}: {
  type: OrderTypeValue;
  status: OrderStatusValue;
  events: { status: OrderStatusValue; createdAt: Date }[];
}) {
  const flow = getStatusFlow(type);
  const reachedAt = new Map<OrderStatusValue, Date>();
  for (const event of events) {
    if (!reachedAt.has(event.status)) reachedAt.set(event.status, event.createdAt);
  }

  const cancelled = status === "CANCELLED";
  const currentIndex = cancelled
    ? Math.max(...flow.map((step, index) => (reachedAt.has(step) ? index : -1)))
    : flow.indexOf(status);

  const steps: { key: OrderStatusValue; state: "done" | "current" | "upcoming" | "cancelled" }[] =
    flow.map((step, index) => ({
      key: step,
      state:
        index < currentIndex || (index === currentIndex && (cancelled || step === "DELIVERED"))
          ? "done"
          : index === currentIndex
            ? "current"
            : "upcoming",
    }));
  if (cancelled) {
    steps.splice(currentIndex + 1, steps.length, { key: "CANCELLED", state: "cancelled" });
  }

  return (
    <ol className="relative space-y-0">
      {steps.map((step, index) => {
        const time = reachedAt.get(step.key);
        const isLast = index === steps.length - 1;
        return (
          <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast && (
              <span
                className={cn(
                  "absolute top-8 left-[15px] h-[calc(100%-2rem)] w-0.5",
                  step.state === "done" ? "bg-basil-500" : "bg-stone-200",
                )}
                aria-hidden
              />
            )}
            <span
              className={cn(
                "relative flex size-8 shrink-0 items-center justify-center rounded-full border-2",
                step.state === "done" && "border-basil-500 bg-basil-500 text-white",
                step.state === "current" && "border-brand-600 bg-white",
                step.state === "upcoming" && "border-stone-200 bg-white",
                step.state === "cancelled" && "border-red-500 bg-red-500 text-white",
              )}
              aria-hidden
            >
              {step.state === "done" && <Check className="size-4" />}
              {step.state === "cancelled" && <X className="size-4" />}
              {step.state === "current" && (
                <span className="size-3 animate-pulse rounded-full bg-brand-600" />
              )}
            </span>
            <div className="pt-1">
              <p
                className={cn(
                  "font-semibold",
                  step.state === "upcoming" && "text-stone-400",
                  step.state === "current" && "text-brand-700",
                  step.state === "cancelled" && "text-red-600",
                )}
              >
                {ORDER_STATUS_LABELS[step.key]}
                {step.state === "current" && <span className="sr-only"> (estado actual)</span>}
              </p>
              {time && (
                <p className="text-sm text-stone-500">
                  <LocalTime date={time.toISOString()} />
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
