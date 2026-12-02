import "server-only";

import { normalizeCouponCode } from "@/lib/coupons";
import { prisma } from "@/lib/db";
import type { CatalogSnapshot, CheckoutItemInput } from "@/lib/orders/checkout";

/**
 * Carga, sin caché, los datos del catálogo necesarios para cotizar el carrito:
 * los productos pedidos, las masas activas y los extras disponibles.
 */
export async function loadCatalogSnapshot(items: CheckoutItemInput[]): Promise<CatalogSnapshot> {
  const productIds = [...new Set(items.map((item) => item.productId))];

  const [products, crusts, extras] = await Promise.all([
    prisma.product.findMany({
      where: { id: { in: productIds }, category: { isActive: true } },
      include: {
        sizes: { where: { size: { isActive: true } }, include: { size: true } },
        ingredients: { include: { ingredient: true } },
      },
    }),
    prisma.crust.findMany({ where: { isActive: true } }),
    prisma.ingredient.findMany({ where: { isExtra: true, isAvailable: true } }),
  ]);

  return {
    products: new Map(
      products.map((product) => [
        product.id,
        {
          id: product.id,
          name: product.name,
          isAvailable: product.isAvailable,
          isCustomizable: product.isCustomizable,
          basePrice: product.basePrice,
          sizes: product.sizes.map(({ size, price }) => ({
            id: size.id,
            name: size.name,
            price,
            extraMultiplier: size.extraMultiplier,
          })),
          ingredients: product.ingredients.map(({ ingredient, isRemovable }) => ({
            id: ingredient.id,
            name: ingredient.name,
            isRemovable,
          })),
        },
      ]),
    ),
    crusts: new Map(
      crusts.map((crust) => [crust.id, { id: crust.id, name: crust.name, price: crust.price }]),
    ),
    extras: new Map(
      extras.map((extra) => [extra.id, { id: extra.id, name: extra.name, price: extra.extraPrice }]),
    ),
  };
}

export async function findCouponByCode(code: string) {
  const normalized = normalizeCouponCode(code);
  if (!normalized) return null;
  return prisma.coupon.findUnique({ where: { code: normalized } });
}
