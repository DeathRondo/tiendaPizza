/**
 * Lógica del carrito (funciones puras, sin React).
 *
 * Dos productos iguales con la misma configuración (tamaño, masa, extras,
 * ingredientes quitados y nota) se agrupan en una sola línea sumando cantidades.
 */

/** Datos necesarios para dibujar la ilustración o foto de un producto. */
export type ProductArtData = {
  name: string;
  categorySlug: string;
  imageUrl: string | null;
  isCustomizable: boolean;
  toppings: string[];
};

export type CartItem = {
  /** Identifica la configuración: misma clave = misma línea del carrito. */
  key: string;
  productId: number;
  slug: string;
  name: string;
  art: ProductArtData;
  size: { id: number; name: string } | null;
  crust: { id: number; name: string } | null;
  /** Extras con su precio ya ajustado al tamaño elegido. */
  extras: { id: number; name: string; price: number }[];
  removed: { id: number; name: string }[];
  notes: string;
  /** Precio unitario mostrado en el carrito. El servidor lo recalcula al pedir. */
  unitPrice: number;
  quantity: number;
};

export type NewCartItem = Omit<CartItem, "key">;

export const MAX_ITEM_QUANTITY = 20;
export const MAX_NOTES_LENGTH = 200;
export const MAX_EXTRAS = 8;

export function clampQuantity(quantity: number) {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(Math.max(Math.trunc(quantity), 1), MAX_ITEM_QUANTITY);
}

export function buildCartItemKey(
  item: Pick<CartItem, "productId" | "size" | "crust" | "extras" | "removed" | "notes">,
) {
  const ids = (list: { id: number }[]) =>
    list
      .map((entry) => entry.id)
      .sort((a, b) => a - b)
      .join(",");

  return [
    item.productId,
    item.size?.id ?? "",
    item.crust?.id ?? "",
    ids(item.extras),
    ids(item.removed),
    item.notes.trim().toLowerCase(),
  ].join("|");
}

/** Agrega un producto: si ya existe la misma configuración, suma la cantidad. */
export function addCartItem(items: CartItem[], newItem: NewCartItem): CartItem[] {
  const notes = newItem.notes.trim().slice(0, MAX_NOTES_LENGTH);
  const key = buildCartItemKey({ ...newItem, notes });
  const existing = items.find((item) => item.key === key);

  if (existing) {
    return items.map((item) =>
      item.key === key
        ? {
            ...item,
            unitPrice: newItem.unitPrice,
            quantity: clampQuantity(item.quantity + newItem.quantity),
          }
        : item,
    );
  }

  return [...items, { ...newItem, notes, key, quantity: clampQuantity(newItem.quantity) }];
}

/** Cambia la cantidad de una línea. Una cantidad de 0 o menos la elimina. */
export function updateCartItemQuantity(items: CartItem[], key: string, quantity: number) {
  if (quantity <= 0) return items.filter((item) => item.key !== key);
  return items.map((item) =>
    item.key === key ? { ...item, quantity: clampQuantity(quantity) } : item,
  );
}

export function getCartCount(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartSubtotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

/** Datos mínimos que se envían al servidor: ids y cantidad, nunca precios. */
export function toCheckoutItem(item: CartItem) {
  return {
    productId: item.productId,
    sizeId: item.size?.id ?? null,
    crustId: item.crust?.id ?? null,
    extraIds: item.extras.map((extra) => extra.id),
    removedIngredientIds: item.removed.map((ingredient) => ingredient.id),
    notes: item.notes,
    quantity: item.quantity,
  };
}

/** Resumen legible de la configuración: ["Mediana · Delgada", "Extra: Tocino", "Sin: Cebolla"]. */
export function describeCartItem(
  item: Pick<CartItem, "size" | "crust" | "extras" | "removed" | "notes">,
) {
  const lines: string[] = [];
  const base = [item.size?.name, item.crust?.name].filter(Boolean).join(" · ");
  if (base) lines.push(base);
  if (item.extras.length > 0) lines.push(`Extra: ${item.extras.map((e) => e.name).join(", ")}`);
  if (item.removed.length > 0) lines.push(`Sin: ${item.removed.map((r) => r.name).join(", ")}`);
  if (item.notes) lines.push(`Nota: ${item.notes}`);
  return lines;
}
