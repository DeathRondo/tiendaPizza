"use server";

import { refresh } from "next/cache";

import { createRateLimiter } from "@/lib/auth/rate-limit";
import { isValidTrackingToken } from "@/lib/data/orders";
import { prisma } from "@/lib/db";
import { canUploadTransferProof, detectImageType, MAX_PROOF_BYTES } from "@/lib/transfer-proof";

export type UploadProofResult = { ok: true } | { ok: false; error: string };

// Cada subida cuenta como un intento: hasta 10 cada 10 minutos por pedido.
const uploadLimiter = createRateLimiter({ maxFailures: 10, windowMs: 10 * 60 * 1000 });

/**
 * El cliente sube (o reemplaza) la captura de su transferencia desde la página
 * de seguimiento. Es un endpoint público: el token del pedido es la llave y se
 * valida todo en el servidor (tipo real del archivo, tamaño y estado del pago).
 */
export async function uploadTransferProof(formData: FormData): Promise<UploadProofResult> {
  const token = formData.get("token");
  const file = formData.get("proof");

  if (typeof token !== "string" || !isValidTrackingToken(token)) {
    return { ok: false, error: "No encontramos este pedido." };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Elige la imagen del comprobante." };
  }
  if (file.size > MAX_PROOF_BYTES) {
    return { ok: false, error: "La imagen pesa más de 2 MB. Prueba con una captura de pantalla." };
  }

  const order = await prisma.order.findUnique({
    where: { trackingToken: token },
    select: { id: true, status: true, paymentMethod: true, paymentStatus: true },
  });
  if (!order) return { ok: false, error: "No encontramos este pedido." };
  if (!canUploadTransferProof(order)) {
    return {
      ok: false,
      error:
        order.paymentStatus === "PAID"
          ? "El pago de este pedido ya está confirmado."
          : "Este pedido no admite comprobantes de transferencia.",
    };
  }

  // Se cuenta por pedido existente (así un token inventado no ocupa memoria).
  const retryAfter = uploadLimiter.retryAfter(token);
  if (retryAfter > 0) {
    return {
      ok: false,
      error: `Hiciste muchos intentos seguidos. Vuelve a intentarlo en ${Math.ceil(retryAfter / 60)} min.`,
    };
  }
  uploadLimiter.registerFailure(token);

  const data = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectImageType(data);
  if (!mimeType) {
    return { ok: false, error: "El archivo no es una imagen válida. Usa una captura en JPG, PNG o WebP." };
  }

  await prisma.$transaction([
    prisma.transferProof.upsert({
      where: { orderId: order.id },
      create: { orderId: order.id, mimeType, size: data.byteLength, data },
      update: { mimeType, size: data.byteLength, data },
    }),
    // Si el local había marcado el pago como fallido, el nuevo comprobante vuelve a quedar por revisar.
    prisma.order.updateMany({
      where: { id: order.id, paymentStatus: "FAILED" },
      data: { paymentStatus: "PENDING" },
    }),
  ]);

  refresh();
  return { ok: true };
}
