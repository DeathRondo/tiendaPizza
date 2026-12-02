import "server-only";

import { isValidTrackingToken } from "@/lib/data/orders";
import { prisma } from "@/lib/db";
import { isProofMimeType, PROOF_EXTENSIONS } from "@/lib/transfer-proof";

/**
 * Lectura de la imagen del comprobante. Es la única consulta que trae `data`
 * (los bytes); el resto del sistema solo pide la fecha o si existe.
 */
const proofFileSelect = { orderId: true, data: true, mimeType: true } as const;

/** Para la página del cliente: el token del pedido funciona como llave. */
export async function getTransferProofFileByToken(token: string) {
  if (!isValidTrackingToken(token)) return null;
  return prisma.transferProof.findFirst({
    where: { order: { trackingToken: token } },
    select: proofFileSelect,
  });
}

/** Para el panel (la ruta verifica la sesión antes de llamar a esta función). */
export async function getTransferProofFileByOrderId(orderId: number) {
  return prisma.transferProof.findUnique({ where: { orderId }, select: proofFileSelect });
}

type ProofFile = NonNullable<Awaited<ReturnType<typeof getTransferProofFileByOrderId>>>;

/** Respuesta privada con la imagen: sin caché compartida y sin "adivinar" el tipo. */
export function transferProofResponse(proof: ProofFile) {
  const extension = isProofMimeType(proof.mimeType) ? PROOF_EXTENSIONS[proof.mimeType] : "bin";
  return new Response(new Uint8Array(proof.data), {
    headers: {
      "Content-Type": isProofMimeType(proof.mimeType) ? proof.mimeType : "application/octet-stream",
      "Content-Disposition": `inline; filename="comprobante-pedido-${proof.orderId}.${extension}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
