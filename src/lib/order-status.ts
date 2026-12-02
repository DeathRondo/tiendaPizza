/**
 * Flujo de estados de un pedido.
 *
 * Envío a domicilio: Recibido → Confirmado → En preparación → En camino → Entregado
 * Retiro en local:   Recibido → Confirmado → En preparación → Listo para retirar → Entregado
 * Cualquier pedido no finalizado puede cancelarse.
 */

export type OrderStatusValue =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export type OrderTypeValue = "DELIVERY" | "PICKUP";

export const ORDER_STATUS_LABELS: Record<OrderStatusValue, string> = {
  PENDING: "Recibido",
  CONFIRMED: "Confirmado",
  PREPARING: "En preparación",
  READY: "Listo para retirar",
  OUT_FOR_DELIVERY: "En camino",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

export const ORDER_STATUS_DESCRIPTIONS: Record<OrderStatusValue, string> = {
  PENDING: "Recibimos tu pedido y lo revisaremos en breve.",
  CONFIRMED: "Tu pedido fue confirmado por la tienda.",
  PREPARING: "Estamos preparando tu pedido.",
  READY: "Tu pedido está listo. ¡Puedes pasar a retirarlo!",
  OUT_FOR_DELIVERY: "Tu pedido va en camino.",
  DELIVERED: "Pedido entregado. ¡Que lo disfrutes!",
  CANCELLED: "El pedido fue cancelado.",
};

export const ORDER_TYPE_LABELS: Record<OrderTypeValue, string> = {
  DELIVERY: "Envío a domicilio",
  PICKUP: "Retiro en local",
};

export const PAYMENT_METHOD_LABELS = {
  CASH: "Efectivo",
  CARD: "Tarjeta al recibir",
  TRANSFER: "Transferencia",
  ONLINE: "Pago en línea",
} as const;

export const PAYMENT_STATUS_LABELS = {
  PENDING: "Pendiente",
  PAID: "Pagado",
  FAILED: "Fallido",
  REFUNDED: "Reembolsado",
} as const;

/** Estados en orden para cada tipo de pedido (sin "Cancelado"). */
export function getStatusFlow(type: OrderTypeValue): OrderStatusValue[] {
  return type === "DELIVERY"
    ? ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"]
    : ["PENDING", "CONFIRMED", "PREPARING", "READY", "DELIVERED"];
}

export function isFinalStatus(status: OrderStatusValue) {
  return status === "DELIVERED" || status === "CANCELLED";
}

/** Siguiente estado del flujo, o `null` si el pedido ya terminó. */
export function getNextStatus(
  type: OrderTypeValue,
  status: OrderStatusValue,
): OrderStatusValue | null {
  if (isFinalStatus(status)) return null;
  const flow = getStatusFlow(type);
  const index = flow.indexOf(status);
  return index >= 0 && index < flow.length - 1 ? flow[index + 1] : null;
}

/** Si se permite pasar de un estado a otro (solo avanzar en el flujo o cancelar). */
export function canTransition(
  type: OrderTypeValue,
  from: OrderStatusValue,
  to: OrderStatusValue,
) {
  if (isFinalStatus(from) || from === to) return false;
  if (to === "CANCELLED") return true;
  const flow = getStatusFlow(type);
  const fromIndex = flow.indexOf(from);
  const toIndex = flow.indexOf(to);
  return fromIndex >= 0 && toIndex > fromIndex;
}
