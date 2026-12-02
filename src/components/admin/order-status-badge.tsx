import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatusValue,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<OrderStatusValue, string> = {
  PENDING: "bg-cheese-200 text-cheese-700 ring-cheese-300",
  CONFIRMED: "bg-sky-100 text-sky-800 ring-sky-200",
  PREPARING: "bg-violet-100 text-violet-800 ring-violet-200",
  READY: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  OUT_FOR_DELIVERY: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  DELIVERED: "bg-basil-100 text-basil-700 ring-basil-200",
  CANCELLED: "bg-stone-100 text-stone-500 ring-stone-200",
};

/** Insignia de estado: siempre con texto, nunca solo color. */
export function OrderStatusBadge({ status }: { status: OrderStatusValue }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        STATUS_STYLES[status],
      )}
    >
      {status === "PENDING" && (
        <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden />
      )}
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: keyof typeof PAYMENT_STATUS_LABELS }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        status === "PAID" && "bg-basil-50 text-basil-700",
        status === "PENDING" && "bg-stone-100 text-stone-600",
        status === "FAILED" && "bg-red-50 text-red-700",
        status === "REFUNDED" && "bg-sky-50 text-sky-700",
      )}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}
