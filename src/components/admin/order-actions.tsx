"use client";

import { ArrowRight, BadgeCheck, Loader2, Printer, XCircle } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { updateOrderStatus, updatePaymentStatus } from "@/app/admin/(panel)/pedidos/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Button } from "@/components/ui/button";
import {
  getNextStatus,
  isFinalStatus,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatusValue,
  type OrderTypeValue,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";

/** Botón compacto para avanzar un pedido al siguiente estado (lista de pedidos). */
export function AdvanceOrderButton({
  orderId,
  type,
  status,
}: {
  orderId: number;
  type: OrderTypeValue;
  status: OrderStatusValue;
}) {
  const [pending, startTransition] = useTransition();
  const next = getNextStatus(type, status);
  if (!next) return null;

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await updateOrderStatus(orderId, next);
          if (result.ok) toast.success(`Pedido marcado como "${ORDER_STATUS_LABELS[next]}"`);
          else toast.error(result.error);
        })
      }
      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-stone-700 transition-colors hover:border-brand-600 hover:bg-brand-600 hover:text-white disabled:opacity-50"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
      {ORDER_STATUS_LABELS[next]}
      <ArrowRight className="size-3.5" aria-hidden />
    </button>
  );
}

/** Confirma el pago de una transferencia después de revisar el comprobante. */
export function ConfirmTransferButton({ orderId }: { orderId: number }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await updatePaymentStatus(orderId, "PAID");
          if (result.ok) toast.success("Pago confirmado");
          else toast.error(result.error);
        })
      }
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        <BadgeCheck className="size-4" aria-hidden />
      )}
      Confirmar pago
    </Button>
  );
}

/** Acciones del detalle de un pedido. */
export function OrderActions({
  orderId,
  type,
  status,
  paymentStatus,
}: {
  orderId: number;
  type: OrderTypeValue;
  status: OrderStatusValue;
  paymentStatus: keyof typeof PAYMENT_STATUS_LABELS;
}) {
  const [pending, startTransition] = useTransition();
  const next = getNextStatus(type, status);

  const run = (action: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) toast.success(success);
      else toast.error(result.error);
    });

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {next && (
        <Button
          disabled={pending}
          onClick={() =>
            run(() => updateOrderStatus(orderId, next), `Pedido marcado como "${ORDER_STATUS_LABELS[next]}"`)
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
          Marcar como {ORDER_STATUS_LABELS[next].toLowerCase()}
        </Button>
      )}

      <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm">
        <span className="text-stone-500">Pago:</span>
        <select
          value={paymentStatus}
          disabled={pending}
          onChange={(event) =>
            run(() => updatePaymentStatus(orderId, event.target.value), "Estado de pago actualizado")
          }
          className={cn(
            "bg-transparent font-semibold focus:outline-none",
            paymentStatus === "PAID" ? "text-basil-700" : "text-stone-800",
          )}
        >
          {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <Button variant="outline" onClick={() => window.print()}>
        <Printer className="size-4" aria-hidden /> Imprimir comanda
      </Button>

      {!isFinalStatus(status) && (
        <ConfirmButton
          label={
            <>
              <XCircle className="size-4" aria-hidden /> Cancelar pedido
            </>
          }
          variant="ghost"
          title="¿Cancelar este pedido?"
          description="El cliente verá el pedido como cancelado en su página de seguimiento. Si usó un cupón, el uso se libera."
          confirmLabel="Sí, cancelar"
          successMessage="Pedido cancelado"
          onConfirm={() => updateOrderStatus(orderId, "CANCELLED")}
        />
      )}
    </div>
  );
}
