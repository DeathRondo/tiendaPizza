import { describe, expect, it } from "vitest";

import {
  addCartItem,
  buildCartItemKey,
  describeCartItem,
  getCartCount,
  getCartSubtotal,
  MAX_ITEM_QUANTITY,
  updateCartItemQuantity,
  type NewCartItem,
} from "@/lib/cart";

const pizza: NewCartItem = {
  productId: 1,
  slug: "pepperoni",
  name: "Pepperoni",
  art: {
    name: "Pepperoni",
    categorySlug: "clasicas",
    imageUrl: null,
    isCustomizable: true,
    toppings: ["Pepperoni"],
  },
  size: { id: 2, name: "Mediana" },
  crust: { id: 1, name: "Tradicional" },
  extras: [
    { id: 9, name: "Tocino", price: 263 },
    { id: 4, name: "Champiñones", price: 188 },
  ],
  removed: [],
  notes: "",
  unitPrice: 1800,
  quantity: 1,
};

describe("buildCartItemKey", () => {
  it("no depende del orden de los extras", () => {
    const reversed = { ...pizza, extras: [...pizza.extras].reverse() };
    expect(buildCartItemKey(pizza)).toBe(buildCartItemKey(reversed));
  });

  it("distingue configuraciones diferentes", () => {
    const large = { ...pizza, size: { id: 3, name: "Familiar" } };
    expect(buildCartItemKey(pizza)).not.toBe(buildCartItemKey(large));
  });
});

describe("addCartItem", () => {
  it("agrupa productos con la misma configuración", () => {
    const items = addCartItem(addCartItem([], pizza), { ...pizza, quantity: 2 });
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(3);
  });

  it("crea líneas separadas para configuraciones distintas", () => {
    const items = addCartItem(addCartItem([], pizza), { ...pizza, notes: "Bien cocida" });
    expect(items).toHaveLength(2);
  });

  it("limita la cantidad máxima por línea", () => {
    const items = addCartItem([], { ...pizza, quantity: 50 });
    expect(items[0].quantity).toBe(MAX_ITEM_QUANTITY);
  });
});

describe("updateCartItemQuantity", () => {
  it("actualiza la cantidad y elimina la línea al llegar a 0", () => {
    const items = addCartItem([], pizza);
    const key = items[0].key;
    expect(updateCartItemQuantity(items, key, 4)[0].quantity).toBe(4);
    expect(updateCartItemQuantity(items, key, 0)).toHaveLength(0);
  });
});

describe("totales del carrito", () => {
  it("suma cantidades y subtotal", () => {
    const items = addCartItem(addCartItem([], { ...pizza, quantity: 2 }), {
      ...pizza,
      productId: 2,
      unitPrice: 500,
      quantity: 1,
    });
    expect(getCartCount(items)).toBe(3);
    expect(getCartSubtotal(items)).toBe(1800 * 2 + 500);
  });
});

describe("describeCartItem", () => {
  it("resume tamaño, masa, extras, ingredientes quitados y nota", () => {
    const lines = describeCartItem({
      ...pizza,
      removed: [{ id: 7, name: "Cebolla morada" }],
      notes: "Cortada en 8",
    });
    expect(lines).toEqual([
      "Mediana · Tradicional",
      "Extra: Tocino, Champiñones",
      "Sin: Cebolla morada",
      "Nota: Cortada en 8",
    ]);
  });
});
