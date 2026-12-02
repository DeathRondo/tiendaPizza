"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { canTransition, ORDER_STATUS_LABELS } from "@/lib/order-status";

type Result = { ok: true } | { ok: false; error: string };

const statusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
]);

class StaleOrderError extends Error {}

/** Cambia el estado de un pedido (solo avanzar en el flujo o cancelar). */
export async function updateOrderStatus(orderId: number, status: string): Promise<Result> {
  const user = await requireUser();
  const parsed = z.object({ orderId: z.number().int().positive(), status: statusSchema }).safeParse({
    orderId,
    status,
  });
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.orderId },
    select: { id: true, status: true, type: true, couponId: true, paymentMethod: true, paymentStatus: true },
  });
  if (!order) return { ok: false, error: "El pedido no existe." };

  const next = parsed.data.status;
  if (!canTransition(order.type, order.status, next)) {
    return {
      ok: false,
      error: `No se puede pasar de "${ORDER_STATUS_LABELS[order.status]}" a "${ORDER_STATUS_LABELS[next]}".`,
    };
  }

  // Al entregar un pedido pagado en efectivo o con tarjeta, el cobro ya se hizo.
  const markPaid =
    next === "DELIVERED" &&
    order.paymentStatus === "PENDING" &&
    (order.paymentMethod === "CASH" || order.paymentMethod === "CARD");

  try {
    await prisma.$transaction(async (tx) => {
      // Solo actualiza si nadie cambió el estado mientras tanto (dos personas a la vez).
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: order.status },
        data: { status: next, ...(markPaid && { paymentStatus: "PAID" as const }) },
      });
      if (updated.count === 0) throw new StaleOrderError();

      await tx.orderStatusEvent.create({
        data: { orderId: order.id, status: next, userId: user.id },
      });

      // Cancelar libera el uso del cupón.
      if (next === "CANCELLED" && order.couponId) {
        await tx.coupon.updateMany({
          where: { id: order.couponId, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }
    });
  } catch (error) {
    if (error instanceof StaleOrderError) {
      refresh();
      return { ok: false, error: "Otra persona actualizó este pedido. Revisa su estado actual." };
    }
    throw error;
  }

  refresh();
  return { ok: true };
}

export async function updatePaymentStatus(orderId: number, paymentStatus: string): Promise<Result> {
  await requireUser();
  const parsed = z
    .object({
      orderId: z.number().int().positive(),
      paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]),
    })
    .safeParse({ orderId, paymentStatus });
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };

  const updated = await prisma.order.updateMany({
    where: { id: parsed.data.orderId },
    data: { paymentStatus: parsed.data.paymentStatus },
  });
  if (updated.count === 0) return { ok: false, error: "El pedido no existe." };

  refresh();
  return { ok: true };
}
