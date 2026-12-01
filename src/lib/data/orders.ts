import "server-only";

import { prisma } from "@/lib/db";

/**
 * Pedido para la página pública de seguimiento. El token es aleatorio y largo,
 * así que funciona como un enlace privado. Se lee sin caché: el estado cambia.
 */
export async function getOrderByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  return prisma.order.findUnique({
    where: { trackingToken: token },
    include: {
      items: { include: { extras: true }, orderBy: { id: "asc" } },
      statusEvents: { orderBy: { createdAt: "asc" } },
    },
  });
}

export type PublicOrder = NonNullable<Awaited<ReturnType<typeof getOrderByToken>>>;
