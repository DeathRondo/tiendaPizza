/**
 * Cotización y validación de pedidos.
 *
 * Funciones puras (sin acceso a la base de datos) que reciben el catálogo
 * vigente y recalculan cada producto del carrito. El servidor las usa antes
 * de mostrar el resumen del checkout y antes de guardar el pedido, así los
 * precios siempre salen de la base de datos y no del navegador.
 */
import { z } from "zod";

import { MAX_EXTRAS, MAX_ITEM_QUANTITY, MAX_NOTES_LENGTH } from "@/lib/cart";
import { validateCoupon, type CouponRules } from "@/lib/coupons";
import { computeDeliveryFee, computeOrderTotals, computeUnitPrice, scaleBySize } from "@/lib/pricing";

// ─── Esquemas de entrada (validados con Zod en el servidor) ────────────────

export const checkoutItemSchema = z.object({
  productId: z.number().int().positive(),
  sizeId: z.number().int().positive().nullable(),
  crustId: z.number().int().positive().nullable(),
  extraIds: z.array(z.number().int().positive()).max(MAX_EXTRAS),
  removedIngredientIds: z.array(z.number().int().positive()).max(40),
  notes: z.string().trim().max(MAX_NOTES_LENGTH),
  quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
});

export type CheckoutItemInput = z.infer<typeof checkoutItemSchema>;

export const orderTypeSchema = z.enum(["DELIVERY", "PICKUP"]);

export const quoteInputSchema = z.object({
  items: z.array(checkoutItemSchema).min(1).max(50),
  type: orderTypeSchema,
  couponCode: z.string().trim().max(40).optional(),
});

export type QuoteInput = z.infer<typeof quoteInputSchema>;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

export const placeOrderSchema = quoteInputSchema
  .extend({
    customerName: z
      .string()
      .trim()
      .min(2, "Ingresa tu nombre.")
      .max(80, "El nombre es demasiado largo."),
    customerPhone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s()-]{6,25}$/, "Ingresa un teléfono válido."),
    customerEmail: z
      .union([z.literal(""), z.email("Ingresa un correo válido.")])
      .optional()
      .transform((value) => (value ? value.toLowerCase() : undefined)),
    address: optionalText(200),
    addressReference: optionalText(200),
    notes: optionalText(500),
    paymentMethod: z.enum(["CASH", "CARD", "TRANSFER"]),
    cashChangeFor: z.number().int().positive().nullable().optional(),
    /** Campo trampa: los humanos no lo ven; si viene con texto, es un bot. */
    website: z.string().max(0).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "DELIVERY" && (!data.address || data.address.length < 5)) {
      ctx.addIssue({
        code: "custom",
        path: ["address"],
        message: "Ingresa la dirección de entrega.",
      });
    }
  });

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;

// ─── Catálogo vigente ───────────────────────────────────────────────────────

export type CatalogProduct = {
  id: number;
  name: string;
  isAvailable: boolean;
  isCustomizable: boolean;
  basePrice: number;
  sizes: { id: number; name: string; price: number; extraMultiplier: number }[];
  ingredients: { id: number; name: string; isRemovable: boolean }[];
};

export type CatalogSnapshot = {
  products: Map<number, CatalogProduct>;
  /** Solo masas activas. */
  crusts: Map<number, { id: number; name: string; price: number }>;
  /** Solo ingredientes ofrecidos como extra y disponibles. */
  extras: Map<number, { id: number; name: string; price: number }>;
};

// ─── Precio de cada producto ────────────────────────────────────────────────

export type PricedItem = {
  index: number;
  productId: number;
  productName: string;
  sizeName: string | null;
  crustName: string | null;
  extras: { name: string; price: number }[];
  removedIngredients: string[];
  notes: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type ItemIssue = { index: number; productId: number; message: string };

/** Recalcula cada producto del carrito con el catálogo vigente. */
export function priceCartItems(items: CheckoutItemInput[], catalog: CatalogSnapshot) {
  const priced: PricedItem[] = [];
  const issues: ItemIssue[] = [];

  items.forEach((item, index) => {
    const fail = (message: string) => issues.push({ index, productId: item.productId, message });
    const product = catalog.products.get(item.productId);

    if (!product) return fail("Este producto ya no está en el menú.");
    if (!product.isAvailable) return fail(`${product.name} está agotado por ahora.`);

    // Tamaño: obligatorio si el producto tiene tamaños.
    let size: CatalogProduct["sizes"][number] | null = null;
    if (product.sizes.length > 0) {
      size = product.sizes.find((option) => option.id === item.sizeId) ?? null;
      if (!size) return fail(`Elige un tamaño disponible para ${product.name}.`);
    } else if (item.sizeId !== null) {
      return fail(`${product.name} no tiene tamaños.`);
    }

    const customizing =
      item.crustId !== null || item.extraIds.length > 0 || item.removedIngredientIds.length > 0;
    if (customizing && !product.isCustomizable) {
      return fail(`${product.name} no se puede personalizar.`);
    }

    // Masa
    let crust: { name: string; price: number } | null = null;
    if (item.crustId !== null) {
      crust = catalog.crusts.get(item.crustId) ?? null;
      if (!crust) return fail(`La masa elegida para ${product.name} ya no está disponible.`);
    } else if (product.isCustomizable && catalog.crusts.size > 0) {
      return fail(`Elige el tipo de masa para ${product.name}.`);
    }

    // Extras
    const uniqueExtraIds = [...new Set(item.extraIds)];
    const extras = uniqueExtraIds.map((id) => catalog.extras.get(id));
    if (extras.some((extra) => !extra)) {
      return fail(`Uno de los extras de ${product.name} ya no está disponible.`);
    }

    // Ingredientes quitados: deben ser del producto y removibles
    const removed = [...new Set(item.removedIngredientIds)].map((id) =>
      product.ingredients.find((ingredient) => ingredient.id === id),
    );
    if (removed.some((ingredient) => !ingredient || !ingredient.isRemovable)) {
      return fail(`Hay un ingrediente de ${product.name} que no se puede quitar.`);
    }

    const multiplier = size?.extraMultiplier ?? 1;
    const validExtras = extras as { name: string; price: number }[];
    const { unitPrice } = computeUnitPrice({
      basePrice: size?.price ?? product.basePrice,
      sizeMultiplier: multiplier,
      crustPrice: crust?.price ?? 0,
      extraPrices: validExtras.map((extra) => extra.price),
    });

    priced.push({
      index,
      productId: product.id,
      productName: product.name,
      sizeName: size?.name ?? null,
      crustName: crust?.name ?? null,
      extras: validExtras.map((extra) => ({
        name: extra.name,
        price: scaleBySize(extra.price, multiplier),
      })),
      removedIngredients: removed.map((ingredient) => ingredient!.name),
      notes: item.notes,
      unitPrice,
      quantity: item.quantity,
      lineTotal: unitPrice * item.quantity,
    });
  });

  return { priced, issues };
}

// ─── Cotización completa ────────────────────────────────────────────────────

export type QuoteSettings = {
  deliveryFee: number;
  freeDeliveryThreshold: number | null;
  minOrderAmount: number;
};

export type Quote = {
  items: PricedItem[];
  issues: ItemIssue[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  coupon: { code: string; description: string | null } | null;
  couponError: string | null;
  minOrderAmount: number;
  meetsMinimum: boolean;
};

export function buildQuote({
  items,
  type,
  catalog,
  settings,
  coupon,
  couponCode,
  now,
  formatAmount,
}: {
  items: CheckoutItemInput[];
  type: "DELIVERY" | "PICKUP";
  catalog: CatalogSnapshot;
  settings: QuoteSettings;
  /** Cupón encontrado en la base de datos (null si no existe). */
  coupon: (CouponRules & { description: string | null }) | null;
  /** Código que ingresó el cliente (vacío si no ingresó ninguno). */
  couponCode?: string;
  now?: Date;
  formatAmount?: (cents: number) => string;
}): Quote {
  const { priced, issues } = priceCartItems(items, catalog);
  const subtotal = priced.reduce((sum, item) => sum + item.lineTotal, 0);

  let discount = 0;
  let couponError: string | null = null;
  let appliedCoupon: Quote["coupon"] = null;

  if (couponCode) {
    const result = validateCoupon(coupon, subtotal, { now, formatAmount });
    if (result.valid && coupon) {
      discount = result.discount;
      appliedCoupon = { code: coupon.code, description: coupon.description };
    } else if (!result.valid) {
      couponError = result.reason;
    }
  }

  const totals = computeOrderTotals({
    subtotal,
    discount,
    deliveryFee: computeDeliveryFee(type, subtotal, settings),
  });

  return {
    items: priced,
    issues,
    ...totals,
    coupon: appliedCoupon,
    couponError,
    minOrderAmount: settings.minOrderAmount,
    meetsMinimum: subtotal >= settings.minOrderAmount,
  };
}

/** Número de pedido legible: 42 → "#0042". */
export function formatOrderNumber(id: number) {
  return `#${String(id).padStart(4, "0")}`;
}

/** Deja solo los dígitos de un teléfono para compararlo. */
export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "");
}
