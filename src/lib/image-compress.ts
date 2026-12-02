/**
 * Reduce una imagen en el navegador antes de subirla: la achica (lado mayor
 * ≤ `maxSide`) y la convierte a JPEG, bajando la calidad hasta que pese menos
 * de `maxBytes`. Una captura de un comprobante queda legible y pesa unos
 * cientos de KB. Solo funciona en el navegador (usa canvas).
 */
export async function compressImage(
  file: Blob,
  { maxSide = 2000, maxBytes = 1_500_000 }: { maxSide?: number; maxBytes?: number } = {},
): Promise<Blob> {
  const image = await decodeImage(file);
  try {
    let scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    for (let attempt = 0; attempt < 4; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas no disponible");
      // Fondo blanco: las zonas transparentes de un PNG quedarían negras en JPEG.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image.source, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.85, 0.7, 0.55]) {
        const blob = await canvasToBlob(canvas, quality);
        if (blob.size <= maxBytes) return blob;
      }
      scale *= 0.75;
    }
    throw new Error("La imagen sigue siendo muy pesada");
  } finally {
    image.release();
  }
}

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

async function decodeImage(file: Blob): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // Algunos navegadores no decodifican ciertos formatos así: se intenta con <img>.
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  return {
    source: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    release: () => URL.revokeObjectURL(url),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo comprimir la imagen"))),
      "image/jpeg",
      quality,
    );
  });
}
