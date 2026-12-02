import { getCurrentUser } from "@/lib/auth/dal";
import { getTransferProofFileByOrderId, transferProofResponse } from "@/lib/data/transfer-proofs";

/** Imagen del comprobante para el panel. Requiere una sesión activa (admin o staff). */
export async function GET(_request: Request, { params }: RouteContext<"/admin/pedidos/[id]/comprobante">) {
  const user = await getCurrentUser();
  if (!user) return new Response("No autorizado", { status: 401 });

  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return new Response("No encontrado", { status: 404 });
  }

  const proof = await getTransferProofFileByOrderId(orderId);
  if (!proof) return new Response("No encontrado", { status: 404 });
  return transferProofResponse(proof);
}
