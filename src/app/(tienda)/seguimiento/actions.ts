"use server";

import { redirect } from "next/navigation";

import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/orders/checkout";

export type LookupState = { error?: string };

/** Busca un pedido por número + teléfono y redirige a su página de seguimiento. */
export async function lookupOrder(_previous: LookupState, formData: FormData): Promise<LookupState> {
  const orderId = Number(String(formData.get("orderNumber") ?? "").replace(/\D/g, ""));
  const phone = normalizePhone(String(formData.get("phone") ?? ""));

  if (!Number.isSafeInteger(orderId) || orderId <= 0 || phone.length < 6) {
    return { error: "Ingresa el número de pedido y el teléfono con el que lo hiciste." };
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { trackingToken: true, customerPhone: true },
  });

  // Se acepta el teléfono con o sin código de país.
  const stored = order ? normalizePhone(order.customerPhone) : "";
  const matches =
    stored.length > 0 &&
    (stored === phone ||
      (Math.min(stored.length, phone.length) >= 7 &&
        (stored.endsWith(phone) || phone.endsWith(stored))));

  if (!order || !matches) {
    return { error: "No encontramos un pedido con esos datos. Revisa el número y el teléfono." };
  }

  redirect(`/pedido/${order.trackingToken}`);
}
