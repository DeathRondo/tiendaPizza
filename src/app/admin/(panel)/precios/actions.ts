"use server";

import { refresh, updateTag } from "next/cache";

import { parsePriceChanges } from "@/lib/admin/price-editor";
import { requireAdmin } from "@/lib/auth/dal";
import { CACHE_TAGS } from "@/lib/data/store";
import { prisma } from "@/lib/db";

export type SavePricesResult =
  | { ok: true; updated: number }
  | { ok: false; error: string; invalidKeys: string[] };

/**
 * Guarda en una sola transacción los precios modificados en el editor.
 * Solo llegan las casillas que cambiaron; el servidor vuelve a validar cada monto.
 */
export async function savePrices(input: unknown): Promise<SavePricesResult> {
  await requireAdmin();
  const parsed = parsePriceChanges(input);
  if (!parsed.ok) return parsed;
  if (parsed.sizes.length === 0 && parsed.products.length === 0) return { ok: true, updated: 0 };

  const updated = await prisma.$transaction(async (tx) => {
    let count = 0;
    for (const { id, price } of parsed.sizes) {
      count += (await tx.productSize.updateMany({ where: { id }, data: { price } })).count;
    }
    for (const { id, price } of parsed.products) {
      // El precio único solo aplica a productos sin tamaños.
      count += (await tx.product.updateMany({ where: { id, sizes: { none: {} } }, data: { basePrice: price } }))
        .count;
    }
    return count;
  });

  // El menú de la tienda está en caché: se invalida para que muestre los precios nuevos.
  updateTag(CACHE_TAGS.menu);
  refresh();
  return { ok: true, updated };
}
