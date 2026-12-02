/**
 * Reglas de precios de la tienda. Se usan tanto en el navegador (para mostrar
 * el precio mientras el cliente arma su pizza) como en el servidor (para
 * recalcular el pedido: nunca confiamos en los precios que envía el cliente).
 */

/** Ajusta un recargo (extra o masa) según el factor del tamaño elegido. */
export function scaleBySize(price: number, multiplier = 1) {
  return Math.round(price * multiplier);
}

export type UnitPriceInput = {
  /** Precio del tamaño elegido, o precio base si el producto no tiene tamaños. */
  basePrice: number;
  /** Factor de extras del tamaño elegido (1 si no hay tamaño). */
  sizeMultiplier?: number;
  /** Recargo de la masa elegida, sin escalar. */
  crustPrice?: number;
  /** Precio de cada ingrediente extra, sin escalar. */
  extraPrices?: number[];
};

export type UnitPriceBreakdown = {
  base: number;
  crust: number;
  extras: number;
  unitPrice: number;
};

/** Calcula el precio unitario de un producto configurado. */
export function computeUnitPrice({
  basePrice,
  sizeMultiplier = 1,
  crustPrice = 0,
  extraPrices = [],
}: UnitPriceInput): UnitPriceBreakdown {
  const crust = scaleBySize(crustPrice, sizeMultiplier);
  const extras = extraPrices.reduce((sum, price) => sum + scaleBySize(price, sizeMultiplier), 0);
  return { base: basePrice, crust, extras, unitPrice: basePrice + crust + extras };
}

export type DeliverySettings = {
  deliveryFee: number;
  freeDeliveryThreshold: number | null;
};

/** Costo de envío: 0 para retiro en local o si se alcanza el envío gratis. */
export function computeDeliveryFee(
  type: "DELIVERY" | "PICKUP",
  subtotal: number,
  settings: DeliverySettings,
) {
  if (type === "PICKUP") return 0;
  if (settings.freeDeliveryThreshold !== null && subtotal >= settings.freeDeliveryThreshold) {
    return 0;
  }
  return settings.deliveryFee;
}

export type OrderTotals = {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
};

/** Total del pedido. El descuento nunca supera el subtotal. */
export function computeOrderTotals(input: {
  subtotal: number;
  discount?: number;
  deliveryFee?: number;
}): OrderTotals {
  const subtotal = Math.max(0, input.subtotal);
  const discount = Math.min(Math.max(0, input.discount ?? 0), subtotal);
  const deliveryFee = Math.max(0, input.deliveryFee ?? 0);
  return { subtotal, discount, deliveryFee, total: subtotal - discount + deliveryFee };
}
