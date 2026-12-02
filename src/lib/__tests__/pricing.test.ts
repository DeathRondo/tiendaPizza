import { describe, expect, it } from "vitest";

import {
  computeDeliveryFee,
  computeOrderTotals,
  computeUnitPrice,
  scaleBySize,
} from "@/lib/pricing";

describe("scaleBySize", () => {
  it("multiplica el recargo por el factor del tamaño y redondea a centavos", () => {
    expect(scaleBySize(150, 1)).toBe(150);
    expect(scaleBySize(150, 1.5)).toBe(225);
    expect(scaleBySize(125, 1.5)).toBe(188); // 187.5 → 188
    expect(scaleBySize(175, 2)).toBe(350);
  });

  it("usa factor 1 por defecto", () => {
    expect(scaleBySize(99)).toBe(99);
  });
});

describe("computeUnitPrice", () => {
  it("devuelve el precio base cuando no hay masa ni extras", () => {
    expect(computeUnitPrice({ basePrice: 1199 })).toEqual({
      base: 1199,
      crust: 0,
      extras: 0,
      unitPrice: 1199,
    });
  });

  it("suma masa y extras escalados según el tamaño", () => {
    // Mediana (x1.5): base 13.49 + borde de queso 1.50 + pepperoni 1.75 + champiñones 1.25
    const result = computeUnitPrice({
      basePrice: 1349,
      sizeMultiplier: 1.5,
      crustPrice: 150,
      extraPrices: [175, 125],
    });
    expect(result.crust).toBe(225);
    expect(result.extras).toBe(263 + 188);
    expect(result.unitPrice).toBe(1349 + 225 + 263 + 188);
  });
});

describe("computeDeliveryFee", () => {
  const settings = { deliveryFee: 250, freeDeliveryThreshold: 4000 };

  it("no cobra envío en retiro en local", () => {
    expect(computeDeliveryFee("PICKUP", 1000, settings)).toBe(0);
  });

  it("cobra el envío si no se alcanza el mínimo para envío gratis", () => {
    expect(computeDeliveryFee("DELIVERY", 3999, settings)).toBe(250);
  });

  it("aplica envío gratis desde el umbral configurado", () => {
    expect(computeDeliveryFee("DELIVERY", 4000, settings)).toBe(0);
  });

  it("siempre cobra envío si no hay umbral de envío gratis", () => {
    const noThreshold = { deliveryFee: 300, freeDeliveryThreshold: null };
    expect(computeDeliveryFee("DELIVERY", 99999, noThreshold)).toBe(300);
  });
});

describe("computeOrderTotals", () => {
  it("calcula subtotal - descuento + envío", () => {
    expect(computeOrderTotals({ subtotal: 3000, discount: 500, deliveryFee: 250 })).toEqual({
      subtotal: 3000,
      discount: 500,
      deliveryFee: 250,
      total: 2750,
    });
  });

  it("nunca descuenta más que el subtotal", () => {
    expect(computeOrderTotals({ subtotal: 400, discount: 500, deliveryFee: 250 }).total).toBe(250);
  });
});
