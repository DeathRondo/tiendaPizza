/**
 * Validación y cálculo de cupones de descuento.
 * Funciones puras: no acceden a la base de datos, así se pueden testear.
 */

export type CouponRules = {
  code: string;
  discountType: "PERCENTAGE" | "FIXED";
  /** Porcentaje (1-100) o monto fijo en centavos. */
  value: number;
  minOrderAmount: number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
};

export type CouponValidation =
  | { valid: true; discount: number }
  | { valid: false; reason: string };

/** Normaliza el código ingresado por el cliente: " bienvenido10 " → "BIENVENIDO10". */
export function normalizeCouponCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

/** Monto de descuento que aplica un cupón sobre un subtotal (sin validar reglas). */
export function computeCouponDiscount(
  coupon: Pick<CouponRules, "discountType" | "value">,
  subtotal: number,
) {
  if (subtotal <= 0) return 0;
  const raw =
    coupon.discountType === "PERCENTAGE"
      ? Math.round((subtotal * Math.min(Math.max(coupon.value, 0), 100)) / 100)
      : Math.max(coupon.value, 0);
  return Math.min(raw, subtotal);
}

/**
 * Verifica si un cupón puede usarse con el subtotal dado.
 * `formatAmount` permite mostrar el mínimo con la moneda de la tienda.
 */
export function validateCoupon(
  coupon: CouponRules | null | undefined,
  subtotal: number,
  options: { now?: Date; formatAmount?: (cents: number) => string } = {},
): CouponValidation {
  const now = options.now ?? new Date();
  const format = options.formatAmount ?? ((cents: number) => (cents / 100).toFixed(2));

  if (!coupon || !coupon.isActive) {
    return { valid: false, reason: "El cupón no existe o no está activo." };
  }
  if (coupon.startsAt && now < coupon.startsAt) {
    return { valid: false, reason: "El cupón todavía no está vigente." };
  }
  if (coupon.expiresAt && now > coupon.expiresAt) {
    return { valid: false, reason: "El cupón ya venció." };
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, reason: "El cupón alcanzó su límite de usos." };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      reason: `El cupón requiere un pedido mínimo de ${format(coupon.minOrderAmount)}.`,
    };
  }

  return { valid: true, discount: computeCouponDiscount(coupon, subtotal) };
}
