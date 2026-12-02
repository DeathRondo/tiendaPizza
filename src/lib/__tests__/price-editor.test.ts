import { describe, expect, it } from "vitest";

import {
  adjustPrice,
  basePriceKey,
  groupProductsForPriceEditor,
  parsePrice,
  parsePriceChanges,
  roundingOptions,
  sizePriceKey,
} from "@/lib/admin/price-editor";

const CLP = { currency: "CLP", locale: "es-CL" };
const USD = { currency: "USD", locale: "es-US" };
const clean = (text: string) => text.replace(/\s/g, " ");

describe("parsePrice", () => {
  it("acepta montos mayores a 0, con separadores de miles", () => {
    expect(parsePrice("12.990")).toBe(1299000);
    expect(parsePrice("8,50")).toBe(850);
  });

  it("rechaza 0, vacíos, negativos y montos absurdos", () => {
    expect(parsePrice("0")).toBeNull();
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("-5")).toBeNull();
    expect(parsePrice("99999999999")).toBeNull();
  });
});

describe("adjustPrice", () => {
  const none = { step: 1, offset: 0 };

  it("sube y baja en porcentaje", () => {
    expect(adjustPrice(1000, 10, none)).toBe(1100);
    expect(adjustPrice(1299, -10, none)).toBe(1169);
  });

  it("redondea al múltiplo elegido", () => {
    // $12.990 + 10 % = $14.289 → a $100 = $14.300
    expect(adjustPrice(1299000, 10, { step: 10_000, offset: 0 })).toBe(1430000);
  });

  it("puede terminar en 990 (o en ,99)", () => {
    expect(adjustPrice(1299000, 0, { step: 100_000, offset: 1_000 })).toBe(1299000);
    // $14.289 → el más cercano que termina en 990 es $13.990
    expect(adjustPrice(1299000, 10, { step: 100_000, offset: 1_000 })).toBe(1399000);
    expect(adjustPrice(1550000, 0, { step: 100_000, offset: 1_000 })).toBe(1599000);
    expect(adjustPrice(1250, 0, { step: 100, offset: 1 })).toBe(1299);
  });

  it("nunca deja un precio en 0", () => {
    expect(adjustPrice(500, -95, { step: 100_000, offset: 1_000 })).toBe(99000);
    expect(adjustPrice(10, -90, { step: 100, offset: 0 })).toBe(100);
  });
});

describe("roundingOptions", () => {
  it("ofrece redondeos en pesos para monedas sin decimales", () => {
    const labels = roundingOptions(CLP).map((option) => clean(option.label));
    expect(labels).toEqual(["Sin redondear", "A $10", "A $100", "A $1.000", "Terminar en 990"]);
  });

  it("ofrece redondeos en centavos para monedas con decimales", () => {
    const labels = roundingOptions(USD).map((option) => clean(option.label));
    expect(labels).toEqual(["Sin redondear", "A $0.05", "A $0.10", "A $1.00", "Terminar en .99"]);
  });
});

describe("groupProductsForPriceEditor", () => {
  const pizzas = { id: 1, name: "Pizzas", isActive: true };
  const drinks = { id: 2, name: "Bebidas", isActive: true };
  const personal = { id: 10, name: "Personal", sortOrder: 1 };
  const familiar = { id: 12, name: "Familiar", sortOrder: 3 };

  const grouped = groupProductsForPriceEditor([
    {
      id: 100,
      name: "Margarita",
      basePrice: 0,
      isAvailable: true,
      category: pizzas,
      sizes: [{ id: 1000, price: 899, size: personal }],
    },
    {
      id: 101,
      name: "Pepperoni",
      basePrice: 0,
      isAvailable: false,
      category: pizzas,
      sizes: [
        { id: 1002, price: 1799, size: familiar },
        { id: 1001, price: 999, size: personal },
      ],
    },
    { id: 200, name: "Limonada", basePrice: 350, isAvailable: true, category: drinks, sizes: [] },
  ]);

  it("arma una tabla por categoría con las columnas de tamaños ordenadas", () => {
    expect(grouped.map((category) => category.name)).toEqual(["Pizzas", "Bebidas"]);
    expect(grouped[0].sizeColumns.map((column) => column.name)).toEqual(["Personal", "Familiar"]);
    expect(grouped[0].hasSinglePrice).toBe(false);
    expect(grouped[0].products[1].sizes[12]).toEqual({ productSizeId: 1002, price: 1799 });
    expect(grouped[0].products[0].basePrice).toBeNull();
  });

  it("usa precio único para productos sin tamaños", () => {
    expect(grouped[1].sizeColumns).toEqual([]);
    expect(grouped[1].hasSinglePrice).toBe(true);
    expect(grouped[1].products[0].basePrice).toBe(350);
  });
});

describe("parsePriceChanges", () => {
  it("convierte los precios a centavos", () => {
    expect(
      parsePriceChanges({ sizes: [{ id: 1, price: "13.990" }], products: [{ id: 7, price: "2,50" }] }),
    ).toEqual({ ok: true, sizes: [{ id: 1, price: 1399000 }], products: [{ id: 7, price: 250 }] });
  });

  it("informa qué casillas tienen precios inválidos", () => {
    const result = parsePriceChanges({
      sizes: [
        { id: 1, price: "0" },
        { id: 2, price: "10" },
      ],
      products: [{ id: 7, price: "abc" }],
    });
    expect(result).toMatchObject({ ok: false, invalidKeys: [sizePriceKey(1), basePriceKey(7)] });
  });

  it("rechaza datos con otra forma", () => {
    expect(parsePriceChanges({ sizes: [{ id: "1", price: 5 }] })).toMatchObject({ ok: false });
    expect(parsePriceChanges(null)).toMatchObject({ ok: false });
  });
});
