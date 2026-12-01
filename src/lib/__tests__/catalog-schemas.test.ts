import { describe, expect, it } from "vitest";

import {
  categorySchema,
  couponSchema,
  crustSchema,
  ingredientSchema,
  productSchema,
  sizeSchema,
} from "@/lib/admin/catalog-schemas";

const product = {
  name: "Napolitana",
  slug: "",
  description: "Tomate, mozzarella y anchoas",
  categoryId: "1",
  imageUrl: "",
  pricingMode: "sizes",
  basePrice: "",
  sizes: JSON.stringify([
    { sizeId: 1, price: "8.99" },
    { sizeId: 2, price: "12.5" },
  ]),
  ingredients: JSON.stringify([
    { ingredientId: 3, isRemovable: false },
    { ingredientId: 4, isRemovable: true },
  ]),
  isCustomizable: "on",
  isAvailable: "on",
};

describe("productSchema", () => {
  it("convierte precios por tamaño a centavos y checkboxes a booleanos", () => {
    const result = productSchema.parse(product);
    expect(result.id).toBeUndefined();
    expect(result).toMatchObject({
      categoryId: 1,
      basePrice: 0,
      sizes: [
        { sizeId: 1, price: 899 },
        { sizeId: 2, price: 1250 },
      ],
      isCustomizable: true,
      isFeatured: false,
      imageUrl: null,
      sortOrder: 0,
    });
  });

  it("usa el precio único cuando el producto no tiene tamaños", () => {
    const result = productSchema.parse({ ...product, pricingMode: "single", basePrice: "4.5", sizes: "[]" });
    expect(result.basePrice).toBe(450);
    expect(result.sizes).toEqual([]);
  });

  it("exige precios válidos según el modo elegido", () => {
    const noSizes = productSchema.safeParse({ ...product, sizes: "[]" });
    expect(noSizes.error?.issues[0]?.path).toEqual(["sizes"]);

    const zeroPrice = productSchema.safeParse({ ...product, sizes: JSON.stringify([{ sizeId: 1, price: "0" }]) });
    expect(zeroPrice.success).toBe(false);

    const noBase = productSchema.safeParse({ ...product, pricingMode: "single", basePrice: "" });
    expect(noBase.error?.issues[0]?.path).toEqual(["basePrice"]);
  });

  it("valida el slug, la imagen y los ingredientes repetidos", () => {
    expect(productSchema.safeParse({ ...product, slug: "Con Espacios" }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, imageUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, imageUrl: "https://cdn.example.com/pizza.jpg" }).success).toBe(true);
    const repeated = JSON.stringify([
      { ingredientId: 3, isRemovable: true },
      { ingredientId: 3, isRemovable: false },
    ]);
    expect(productSchema.safeParse({ ...product, ingredients: repeated }).success).toBe(false);
  });

  it("rechaza JSON mal formado", () => {
    expect(productSchema.safeParse({ ...product, sizes: "{no-es-json" }).success).toBe(false);
  });
});

describe("catálogo simple", () => {
  it("valida categorías", () => {
    const created = categorySchema.parse({ name: "Pizzas", slug: "pizzas", isActive: "on" });
    expect(created.id).toBeUndefined();
    expect(created).toMatchObject({
      sortOrder: 0,
      isActive: true,
      description: null,
    });
    expect(categorySchema.parse({ id: "4", name: "Pizzas" }).id).toBe(4);
  });

  it("valida tamaños y su factor de extras", () => {
    expect(sizeSchema.parse({ name: "Mediana", extraMultiplier: "1.5" }).extraMultiplier).toBe(1.5);
    expect(sizeSchema.safeParse({ name: "Mediana", extraMultiplier: "0" }).success).toBe(false);
  });

  it("convierte precios de masas e ingredientes", () => {
    expect(crustSchema.parse({ name: "Borde de queso", price: "1.50" }).price).toBe(150);
    expect(ingredientSchema.parse({ name: "Tocino", extraPrice: "1.75", isExtra: "on" })).toMatchObject({
      extraPrice: 175,
      isExtra: true,
      isAvailable: false,
    });
  });
});

describe("couponSchema", () => {
  const coupon = {
    code: " verano 20 ",
    discountType: "PERCENTAGE",
    value: "20",
    minOrderAmount: "15",
    maxUses: "",
    startsAt: "2026-12-01",
    expiresAt: "2026-12-31",
    isActive: "on",
  };

  it("normaliza el código y convierte valores", () => {
    expect(couponSchema.parse(coupon)).toMatchObject({
      code: "VERANO20",
      value: 20,
      minOrderAmount: 1500,
      maxUses: null,
      isActive: true,
    });
    expect(couponSchema.parse({ ...coupon, discountType: "FIXED", value: "5" }).value).toBe(500);
  });

  it("valida porcentajes, montos y fechas", () => {
    expect(couponSchema.safeParse({ ...coupon, value: "150" }).success).toBe(false);
    expect(couponSchema.safeParse({ ...coupon, discountType: "FIXED", value: "0" }).success).toBe(false);
    const dates = couponSchema.safeParse({ ...coupon, startsAt: "2026-12-31", expiresAt: "2026-12-01" });
    expect(dates.error?.issues[0]?.path).toEqual(["expiresAt"]);
    expect(couponSchema.safeParse({ ...coupon, maxUses: "0" }).success).toBe(false);
  });
});
