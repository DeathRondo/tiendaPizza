import { describe, expect, it } from "vitest";

import {
  computeCouponDiscount,
  normalizeCouponCode,
  validateCoupon,
  type CouponRules,
} from "@/lib/coupons";

const baseCoupon: CouponRules = {
  code: "BIENVENIDO10",
  discountType: "PERCENTAGE",
  value: 10,
  minOrderAmount: 1500,
  maxUses: null,
  usedCount: 0,
  isActive: true,
  startsAt: null,
  expiresAt: null,
};

describe("normalizeCouponCode", () => {
  it("pasa a mayúsculas y quita espacios", () => {
    expect(normalizeCouponCode("  bienvenido 10 ")).toBe("BIENVENIDO10");
  });
});

describe("computeCouponDiscount", () => {
  it("calcula descuentos porcentuales redondeados", () => {
    expect(computeCouponDiscount({ discountType: "PERCENTAGE", value: 10 }, 2599)).toBe(260);
  });

  it("limita el descuento fijo al subtotal", () => {
    expect(computeCouponDiscount({ discountType: "FIXED", value: 500 }, 300)).toBe(300);
  });

  it("no descuenta sobre subtotales vacíos", () => {
    expect(computeCouponDiscount({ discountType: "FIXED", value: 500 }, 0)).toBe(0);
  });
});

describe("validateCoupon", () => {
  const now = new Date("2026-06-15T12:00:00Z");

  it("acepta un cupón válido y devuelve el descuento", () => {
    expect(validateCoupon(baseCoupon, 2000, { now })).toEqual({ valid: true, discount: 200 });
  });

  it("rechaza cupones inexistentes o inactivos", () => {
    expect(validateCoupon(null, 2000, { now }).valid).toBe(false);
    expect(validateCoupon({ ...baseCoupon, isActive: false }, 2000, { now }).valid).toBe(false);
  });

  it("rechaza cupones fuera de su vigencia", () => {
    const notYet = { ...baseCoupon, startsAt: new Date("2026-07-01T00:00:00Z") };
    const expired = { ...baseCoupon, expiresAt: new Date("2026-06-01T00:00:00Z") };
    expect(validateCoupon(notYet, 2000, { now })).toEqual({
      valid: false,
      reason: "El cupón todavía no está vigente.",
    });
    expect(validateCoupon(expired, 2000, { now })).toEqual({
      valid: false,
      reason: "El cupón ya venció.",
    });
  });

  it("rechaza cupones sin usos disponibles", () => {
    const result = validateCoupon({ ...baseCoupon, maxUses: 5, usedCount: 5 }, 2000, { now });
    expect(result.valid).toBe(false);
  });

  it("exige el pedido mínimo, mostrando el monto con el formato indicado", () => {
    const formatAmount = (amount: number) => `USD ${amount / 100}`;
    expect(validateCoupon(baseCoupon, 1000, { now, formatAmount })).toEqual({
      valid: false,
      reason: "El cupón requiere un pedido mínimo de USD 15.",
    });
  });
});
