import { z } from "zod";

import { currencyDecimals, formatMoney, parseMoneyInput, type MoneyFormat } from "@/lib/money";

/**
 * Lógica del editor de precios del panel (sin dependencias del servidor, para
 * usarla en el navegador y probarla con Vitest).
 */

/** Precio máximo aceptado: 10 millones en la moneda de la tienda (en centavos). */
export const MAX_PRICE_CENTS = 1_000_000_000;

/** Clave de cada casilla del editor: precio de un tamaño o precio único del producto. */
export const sizePriceKey = (productSizeId: number) => `size:${productSizeId}`;
export const basePriceKey = (productId: number) => `base:${productId}`;

/** Valida un precio escrito en el editor: centavos (> 0) o `null` si no sirve. */
export function parsePrice(value: string): number | null {
  const cents = parseMoneyInput(value);
  return cents !== null && cents > 0 && cents <= MAX_PRICE_CENTS ? cents : null;
}

// ─── Agrupar productos por categoría ────────────────────────────────────────

type ProductWithPrices = {
  id: number;
  name: string;
  basePrice: number;
  isAvailable: boolean;
  category: { id: number; name: string; isActive: boolean };
  sizes: { id: number; price: number; size: { id: number; name: string; sortOrder: number } }[];
};

export type PriceEditorProduct = {
  id: number;
  name: string;
  isAvailable: boolean;
  /** Precio único (centavos) cuando el producto no tiene tamaños; si no, `null`. */
  basePrice: number | null;
  /** Precio por tamaño, indexado por el id del tamaño. */
  sizes: Record<number, { productSizeId: number; price: number }>;
};

export type PriceEditorCategory = {
  id: number;
  name: string;
  isActive: boolean;
  /** Columnas de la tabla: los tamaños que usa al menos un producto de la categoría. */
  sizeColumns: { id: number; name: string }[];
  /** Si algún producto de la categoría tiene precio único (columna "Precio"). */
  hasSinglePrice: boolean;
  products: PriceEditorProduct[];
};

/** Arma una tabla por categoría (respetando el orden recibido). */
export function groupProductsForPriceEditor(products: ProductWithPrices[]): PriceEditorCategory[] {
  const categories = new Map<number, PriceEditorCategory>();
  const columns = new Map<number, Map<number, { id: number; name: string; sortOrder: number }>>();

  for (const product of products) {
    let category = categories.get(product.category.id);
    if (!category) {
      category = { ...product.category, sizeColumns: [], hasSinglePrice: false, products: [] };
      categories.set(product.category.id, category);
      columns.set(product.category.id, new Map());
    }
    const categoryColumns = columns.get(product.category.id)!;
    for (const item of product.sizes) categoryColumns.set(item.size.id, item.size);

    const hasSizes = product.sizes.length > 0;
    if (!hasSizes) category.hasSinglePrice = true;
    category.products.push({
      id: product.id,
      name: product.name,
      isAvailable: product.isAvailable,
      basePrice: hasSizes ? null : product.basePrice,
      sizes: Object.fromEntries(
        product.sizes.map((item) => [item.size.id, { productSizeId: item.id, price: item.price }]),
      ),
    });
  }

  for (const [categoryId, category] of categories) {
    category.sizeColumns = [...columns.get(categoryId)!.values()]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map(({ id, name }) => ({ id, name }));
  }
  return [...categories.values()];
}

// ─── Ajuste por porcentaje y redondeo ───────────────────────────────────────

export type Rounding = {
  id: string;
  label: string;
  /** Múltiplo al que se redondea (centavos). */
  step: number;
  /** Se resta después de redondear: "Terminar en 990" = múltiplo de 1.000 − 10. */
  offset: number;
};

function decimalSeparator(locale: string) {
  try {
    return new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === "decimal")?.value ?? ".";
  } catch {
    return ".";
  }
}

/** Opciones de redondeo según la moneda (con o sin decimales). */
export function roundingOptions(format: MoneyFormat): Rounding[] {
  const to = (cents: number) => `A ${formatMoney(cents, format)}`;
  if (currencyDecimals(format) === 0) {
    return [
      { id: "none", label: "Sin redondear", step: 100, offset: 0 },
      { id: "10", label: to(1_000), step: 1_000, offset: 0 },
      { id: "100", label: to(10_000), step: 10_000, offset: 0 },
      { id: "1000", label: to(100_000), step: 100_000, offset: 0 },
      { id: "990", label: "Terminar en 990", step: 100_000, offset: 1_000 },
    ];
  }
  return [
    { id: "none", label: "Sin redondear", step: 1, offset: 0 },
    { id: "0.05", label: to(5), step: 5, offset: 0 },
    { id: "0.10", label: to(10), step: 10, offset: 0 },
    { id: "1", label: to(100), step: 100, offset: 0 },
    { id: "99", label: `Terminar en ${decimalSeparator(format.locale)}99`, step: 100, offset: 1 },
  ];
}

/** Sube o baja un precio en `percent` % y lo redondea. Nunca devuelve 0 o menos. */
export function adjustPrice(cents: number, percent: number, rounding: Pick<Rounding, "step" | "offset">) {
  const { step, offset } = rounding;
  const raw = cents * (1 + percent / 100);
  let result = Math.round((raw + offset) / step) * step - offset;
  if (result <= 0) result = step - offset > 0 ? step - offset : step;
  return Math.min(result, MAX_PRICE_CENTS);
}

// ─── Validación de lo que llega al servidor ─────────────────────────────────

const changeSchema = z.object({ id: z.number().int().positive(), price: z.string().max(30) });
const changesSchema = z.object({
  sizes: z.array(changeSchema).max(5000),
  products: z.array(changeSchema).max(5000),
});

type PriceChange = { id: number; price: number };

export type ParsedPriceChanges =
  | { ok: true; sizes: PriceChange[]; products: PriceChange[] }
  | { ok: false; error: string; invalidKeys: string[] };

/** Valida los cambios del editor y convierte los precios a centavos. */
export function parsePriceChanges(input: unknown): ParsedPriceChanges {
  const parsed = changesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Los datos enviados no son válidos.", invalidKeys: [] };

  const invalidKeys: string[] = [];
  const toCents = (list: { id: number; price: string }[], key: (id: number) => string) => {
    // Si un id viene repetido, vale el último.
    const byId = new Map<number, number>();
    for (const { id, price } of list) {
      const cents = parsePrice(price);
      if (cents === null) invalidKeys.push(key(id));
      else byId.set(id, cents);
    }
    return [...byId].map(([id, price]) => ({ id, price }));
  };

  const sizes = toCents(parsed.data.sizes, sizePriceKey);
  const products = toCents(parsed.data.products, basePriceKey);
  if (invalidKeys.length > 0) {
    return {
      ok: false,
      error:
        invalidKeys.length === 1
          ? "Hay un precio inválido: debe ser mayor a 0."
          : `Hay ${invalidKeys.length} precios inválidos: deben ser mayores a 0.`,
      invalidKeys,
    };
  }
  return { ok: true, sizes, products };
}
