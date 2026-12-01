import { describe, expect, it } from "vitest";

import {
  buildQuote,
  formatOrderNumber,
  normalizePhone,
  placeOrderSchema,
  priceCartItems,
  type CatalogSnapshot,
  type CheckoutItemInput,
} from "@/lib/orders/checkout";

const catalog: CatalogSnapshot = {
  products: new Map([
    [
      1,
      {
        id: 1,
        name: "Pepperoni",
        isAvailable: true,
        isCustomizable: true,
        basePrice: 0,
        sizes: [
          { id: 10, name: "Personal", price: 899, extraMultiplier: 1 },
          { id: 11, name: "Mediana", price: 1349, extraMultiplier: 1.5 },
        ],
        ingredients: [
          { id: 100, name: "Salsa de tomate", isRemovable: false },
          { id: 101, name: "Orégano", isRemovable: true },
        ],
      },
    ],
    [
      2,
      {
        id: 2,
        name: "Limonada",
        isAvailable: true,
        isCustomizable: false,
        basePrice: 249,
        sizes: [],
        ingredients: [],
      },
    ],
    [
      3,
      {
        id: 3,
        name: "Tiramisú",
        isAvailable: false,
        isCustomizable: false,
        basePrice: 599,
        sizes: [],
        ingredients: [],
      },
    ],
  ]),
  crusts: new Map([
    [20, { id: 20, name: "Tradicional", price: 0 }],
    [21, { id: 21, name: "Borde de queso", price: 150 }],
  ]),
  extras: new Map([[30, { id: 30, name: "Tocino", price: 175 }]]),
};

const pizza: CheckoutItemInput = {
  productId: 1,
  sizeId: 11,
  crustId: 21,
  extraIds: [30],
  removedIngredientIds: [101],
  notes: "Bien cocida",
  quantity: 2,
};

const drink: CheckoutItemInput = {
  productId: 2,
  sizeId: null,
  crustId: null,
  extraIds: [],
  removedIngredientIds: [],
  notes: "",
  quantity: 1,
};

const settings = { deliveryFee: 250, freeDeliveryThreshold: 4000, minOrderAmount: 800 };

describe("priceCartItems", () => {
  it("recalcula el precio con el catálogo (tamaño, masa y extras escalados)", () => {
    const { priced, issues } = priceCartItems([pizza, drink], catalog);
    expect(issues).toEqual([]);
    // 13.49 + borde 1.50×1.5 (2.25) + tocino 1.75×1.5 (2.63) = 18.37
    expect(priced[0]).toMatchObject({
      productName: "Pepperoni",
      sizeName: "Mediana",
      crustName: "Borde de queso",
      extras: [{ name: "Tocino", price: 263 }],
      removedIngredients: ["Orégano"],
      unitPrice: 1837,
      lineTotal: 3674,
    });
    expect(priced[1]).toMatchObject({ productName: "Limonada", unitPrice: 249, lineTotal: 249 });
  });

  it("reporta productos agotados o inexistentes", () => {
    const { issues } = priceCartItems(
      [{ ...drink, productId: 3 }, { ...drink, productId: 999 }],
      catalog,
    );
    expect(issues.map((issue) => issue.message)).toEqual([
      "Tiramisú está agotado por ahora.",
      "Este producto ya no está en el menú.",
    ]);
  });

  it("rechaza configuraciones inválidas", () => {
    const cases: [Partial<CheckoutItemInput>, string][] = [
      [{ sizeId: null }, "Elige un tamaño disponible para Pepperoni."],
      [{ sizeId: 99 }, "Elige un tamaño disponible para Pepperoni."],
      [{ crustId: null }, "Elige el tipo de masa para Pepperoni."],
      [{ crustId: 77 }, "La masa elegida para Pepperoni ya no está disponible."],
      [{ extraIds: [31] }, "Uno de los extras de Pepperoni ya no está disponible."],
      [{ removedIngredientIds: [100] }, "Hay un ingrediente de Pepperoni que no se puede quitar."],
    ];
    for (const [change, message] of cases) {
      const { issues } = priceCartItems([{ ...pizza, ...change }], catalog);
      expect(issues[0]?.message).toBe(message);
    }
  });

  it("no permite personalizar productos simples", () => {
    const { issues } = priceCartItems([{ ...drink, extraIds: [30] }], catalog);
    expect(issues[0]?.message).toBe("Limonada no se puede personalizar.");
  });
});

describe("buildQuote", () => {
  const coupon = {
    code: "BIENVENIDO10",
    description: "10% de descuento",
    discountType: "PERCENTAGE" as const,
    value: 10,
    minOrderAmount: 1500,
    maxUses: null,
    usedCount: 0,
    isActive: true,
    startsAt: null,
    expiresAt: null,
  };

  it("calcula subtotal, descuento, envío y total", () => {
    const quote = buildQuote({
      items: [pizza, drink],
      type: "DELIVERY",
      catalog,
      settings,
      coupon,
      couponCode: "BIENVENIDO10",
    });
    expect(quote.subtotal).toBe(3923);
    expect(quote.discount).toBe(392);
    expect(quote.deliveryFee).toBe(250);
    expect(quote.total).toBe(3923 - 392 + 250);
    expect(quote.coupon?.code).toBe("BIENVENIDO10");
    expect(quote.meetsMinimum).toBe(true);
  });

  it("informa el error del cupón sin aplicar descuento", () => {
    const quote = buildQuote({
      items: [drink],
      type: "PICKUP",
      catalog,
      settings,
      coupon: null,
      couponCode: "NOEXISTE",
    });
    expect(quote.discount).toBe(0);
    expect(quote.couponError).toBe("El cupón no existe o no está activo.");
    expect(quote.deliveryFee).toBe(0);
    expect(quote.meetsMinimum).toBe(false);
  });
});

describe("placeOrderSchema", () => {
  const base = {
    items: [drink],
    type: "DELIVERY" as const,
    customerName: "María",
    customerPhone: "+1 555 010 2030",
    customerEmail: "",
    address: "Av. Central 123",
    paymentMethod: "CASH" as const,
  };

  it("acepta un pedido válido y limpia campos vacíos", () => {
    const result = placeOrderSchema.parse({ ...base, notes: "  " });
    expect(result.customerEmail).toBeUndefined();
    expect(result.notes).toBeUndefined();
  });

  it("exige dirección para envíos a domicilio", () => {
    const result = placeOrderSchema.safeParse({ ...base, address: "" });
    expect(result.success).toBe(false);
  });

  it("no exige dirección para retiro en local", () => {
    expect(placeOrderSchema.safeParse({ ...base, type: "PICKUP", address: "" }).success).toBe(true);
  });

  it("rechaza teléfonos inválidos y el campo trampa con contenido", () => {
    expect(placeOrderSchema.safeParse({ ...base, customerPhone: "abc" }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...base, website: "spam" }).success).toBe(false);
  });
});

describe("utilidades", () => {
  it("formatea el número de pedido", () => {
    expect(formatOrderNumber(42)).toBe("#0042");
  });

  it("normaliza teléfonos", () => {
    expect(normalizePhone("+1 (555) 010-2030")).toBe("15550102030");
  });
});
