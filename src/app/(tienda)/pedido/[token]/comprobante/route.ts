import { getTransferProofFileByToken, transferProofResponse } from "@/lib/data/transfer-proofs";

/** Imagen del comprobante para el cliente. El token del pedido funciona como llave. */
export async function GET(_request: Request, { params }: RouteContext<"/pedido/[token]/comprobante">) {
  const { token } = await params;
  const proof = await getTransferProofFileByToken(token);
  if (!proof) return new Response("No encontrado", { status: 404 });
  return transferProofResponse(proof);
}
