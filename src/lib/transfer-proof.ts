import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/generated/prisma/enums";

/**
 * Reglas del comprobante de transferencia que sube el cliente. No depende del
 * servidor, así que también se puede usar en componentes cliente y en tests.
 */

/** Tamaño máximo que acepta el servidor. El navegador comprime antes de subir. */
export const MAX_PROOF_BYTES = 2 * 1024 * 1024;

/** Bajo este tamaño la imagen se sube tal cual, sin recomprimirla. */
export const PROOF_SKIP_COMPRESSION_BYTES = 500 * 1024;

export const PROOF_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ProofMimeType = (typeof PROOF_MIME_TYPES)[number];

export const PROOF_EXTENSIONS: Record<ProofMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function isProofMimeType(value: string): value is ProofMimeType {
  return (PROOF_MIME_TYPES as readonly string[]).includes(value);
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function ascii(bytes: Uint8Array, start: number, end: number) {
  return String.fromCharCode(...bytes.subarray(start, end));
}

/**
 * Detecta el tipo real de la imagen por sus primeros bytes ("números mágicos").
 * No se confía en el nombre del archivo ni en el tipo que informa el navegador.
 */
export function detectImageType(bytes: Uint8Array): ProofMimeType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (bytes.length >= PNG_SIGNATURE.length && PNG_SIGNATURE.every((byte, i) => bytes[i] === byte)) {
    return "image/png";
  }
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

type ProofOrder = {
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
};

/**
 * El cliente puede subir (o reemplazar) el comprobante mientras el pago no
 * esté confirmado. Si el local marcó el pago como fallido, puede enviar otro.
 */
export function canUploadTransferProof(order: ProofOrder) {
  return (
    order.paymentMethod === "TRANSFER" &&
    order.status !== "CANCELLED" &&
    (order.paymentStatus === "PENDING" || order.paymentStatus === "FAILED")
  );
}

/** "1.2 MB", "350 KB": para mostrar el peso de la imagen. */
export function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
