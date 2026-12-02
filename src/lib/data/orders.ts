import "server-only";

import { prisma } from "@/lib/db";

/** Formato de los tokens de seguimiento (se valida antes de ir a la base de datos). */
export function isValidTrackingToken(token: string) {
  return /^[A-Za-z0-9_-]{16,64}$/.test(token);
}

/**
 * Pedido para la página pública de seguimiento. El token es aleatorio y largo,
 * así que funciona como un enlace privado. Se lee sin caché: el estado cambia.
 */
export async function getOrderByToken(token: string) {
  if (!isValidTrackingToken(token)) return null;
  return prisma.order.findUnique({
    where: { trackingToken: token },
    include: {
      items: { include: { extras: true }, orderBy: { id: "asc" } },
      statusEvents: { orderBy: { createdAt: "asc" } },
      // Solo la fecha: la imagen se sirve aparte, desde /pedido/[token]/comprobante.
      transferProof: { select: { updatedAt: true } },
    },
  });
}

export type PublicOrder = NonNullable<Awaited<ReturnType<typeof getOrderByToken>>>;
