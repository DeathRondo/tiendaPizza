import { describe, expect, it } from "vitest";

import {
  canUploadTransferProof,
  detectImageType,
  formatFileSize,
  isProofMimeType,
} from "@/lib/transfer-proof";

const bytes = (...values: number[]) => new Uint8Array(values);
const text = (value: string) => new TextEncoder().encode(value);

describe("detectImageType", () => {
  it("reconoce JPEG, PNG y WebP por su contenido", () => {
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0, 0x00))).toBe("image/jpeg");
    expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00))).toBe("image/png");
    const webp = new Uint8Array([...text("RIFF"), 0x24, 0x00, 0x00, 0x00, ...text("WEBPVP8 ")]);
    expect(detectImageType(webp)).toBe("image/webp");
  });

  it("rechaza otros formatos aunque digan ser imágenes", () => {
    expect(detectImageType(text("GIF89a"))).toBeNull();
    expect(detectImageType(text('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull();
    expect(detectImageType(text("%PDF-1.7"))).toBeNull();
    expect(detectImageType(new Uint8Array(0))).toBeNull();
    // Un RIFF que no es WebP (por ejemplo, un WAV).
    expect(detectImageType(new Uint8Array([...text("RIFF"), 0, 0, 0, 0, ...text("WAVE")]))).toBeNull();
  });

  it("no se deja engañar por archivos cortados", () => {
    expect(detectImageType(bytes(0xff, 0xd8))).toBeNull();
    expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47))).toBeNull();
  });
});

describe("isProofMimeType", () => {
  it("solo acepta los tipos permitidos", () => {
    expect(isProofMimeType("image/png")).toBe(true);
    expect(isProofMimeType("image/svg+xml")).toBe(false);
    expect(isProofMimeType("image/heic")).toBe(false);
  });
});

describe("canUploadTransferProof", () => {
  const order = { paymentMethod: "TRANSFER", paymentStatus: "PENDING", status: "PENDING" } as const;

  it("permite subirlo mientras el pago por transferencia está pendiente", () => {
    expect(canUploadTransferProof(order)).toBe(true);
    expect(canUploadTransferProof({ ...order, status: "DELIVERED" })).toBe(true);
  });

  it("permite enviar otro si el pago se marcó como fallido", () => {
    expect(canUploadTransferProof({ ...order, paymentStatus: "FAILED" })).toBe(true);
  });

  it("no lo permite con el pago confirmado o reembolsado", () => {
    expect(canUploadTransferProof({ ...order, paymentStatus: "PAID" })).toBe(false);
    expect(canUploadTransferProof({ ...order, paymentStatus: "REFUNDED" })).toBe(false);
  });

  it("no lo permite en pedidos cancelados ni con otros medios de pago", () => {
    expect(canUploadTransferProof({ ...order, status: "CANCELLED" })).toBe(false);
    expect(canUploadTransferProof({ ...order, paymentMethod: "CASH" })).toBe(false);
    expect(canUploadTransferProof({ ...order, paymentMethod: "CARD" })).toBe(false);
  });
});

describe("formatFileSize", () => {
  it("muestra KB o MB", () => {
    expect(formatFileSize(350 * 1024)).toBe("350 KB");
    expect(formatFileSize(1.25 * 1024 * 1024)).toBe("1.3 MB");
    expect(formatFileSize(100)).toBe("1 KB");
  });
});
