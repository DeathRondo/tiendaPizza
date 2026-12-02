"use client";

import { CheckCircle2, ImagePlus, Loader2, Upload } from "lucide-react";
import { useEffect, useEffectEvent, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { uploadTransferProof } from "@/app/(tienda)/pedido/[token]/actions";
import { LocalTime } from "@/components/local-time";
import { Button } from "@/components/ui/button";
import { compressImage } from "@/lib/image-compress";
import {
  formatFileSize,
  isProofMimeType,
  MAX_PROOF_BYTES,
  PROOF_SKIP_COMPRESSION_BYTES,
} from "@/lib/transfer-proof";
import { cn } from "@/lib/utils";

/** Comprime en el navegador las imágenes pesadas; las capturas livianas van tal cual. */
async function prepareImage(file: File): Promise<Blob> {
  if (isProofMimeType(file.type) && file.size <= PROOF_SKIP_COMPRESSION_BYTES) return file;
  try {
    return await compressImage(file);
  } catch {
    if (isProofMimeType(file.type) && file.size <= MAX_PROOF_BYTES) return file;
    throw new Error("No pudimos procesar esa imagen. Prueba con una captura de pantalla en JPG o PNG.");
  }
}

type Selected = { blob: Blob; url: string };

/**
 * Adjuntar la captura de la transferencia desde la página del pedido: elegir,
 * arrastrar o pegar (Ctrl+V) una imagen, revisar la vista previa y enviarla.
 * Si ya se envió una, se muestra y se puede reemplazar.
 */
export function TransferProofUpload({
  token,
  uploadedAt,
}: {
  token: string;
  /** Fecha (ISO) del comprobante ya recibido, o null si aún no hay. */
  uploadedAt: string | null;
}) {
  const [selected, setSelected] = useState<Selected | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const picking = uploadedAt === null || replacing;
  const busy = preparing || pending;

  // Libera la vista previa anterior al cambiarla o al salir.
  useEffect(() => {
    if (!selected) return;
    return () => URL.revokeObjectURL(selected.url);
  }, [selected]);

  async function handleFile(file: File | null | undefined) {
    if (!file || busy) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Elige una imagen: una captura de pantalla o una foto del comprobante.");
      return;
    }
    setPreparing(true);
    try {
      const blob = await prepareImage(file);
      setSelected({ blob, url: URL.createObjectURL(blob) });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No pudimos leer esa imagen.");
    } finally {
      setPreparing(false);
    }
  }

  // En escritorio también se puede pegar la captura con Ctrl+V / Cmd+V.
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    const file = [...(event.clipboardData?.files ?? [])].find((item) => item.type.startsWith("image/"));
    if (!file) return;
    event.preventDefault();
    void handleFile(file);
  });
  useEffect(() => {
    if (!picking) return;
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [picking]);

  function send() {
    if (!selected) return;
    const formData = new FormData();
    formData.set("token", token);
    formData.set("proof", selected.blob, "comprobante");
    startTransition(async () => {
      const result = await uploadTransferProof(formData);
      // En una transición, para que se aplique junto con los datos nuevos del
      // servidor (si no, se vería un instante la miniatura anterior).
      startTransition(() => {
        if (result.ok) {
          setSelected(null);
          setReplacing(false);
        } else {
          setError(result.error);
        }
      });
      if (result.ok) toast.success("¡Listo! Recibimos tu comprobante.");
    });
  }

  function cancelReplace() {
    setReplacing(false);
    setSelected(null);
    setError(null);
  }

  if (!picking) {
    const imageUrl = `/pedido/${token}/comprobante?v=${Date.parse(uploadedAt)}`;
    return (
      <div className="flex flex-col gap-4 rounded-2xl border border-basil-200 bg-basil-50 p-4 sm:flex-row sm:items-center">
        <a href={imageUrl} target="_blank" rel="noreferrer" className="shrink-0 self-start">
          {/* Imagen privada y dinámica: no pasa por el optimizador de next/image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Comprobante enviado"
            className="h-24 w-20 rounded-lg border border-basil-200 bg-white object-cover object-top"
          />
        </a>
        <div className="flex-1 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-basil-700">
            <CheckCircle2 className="size-4" aria-hidden /> Comprobante recibido
          </p>
          <p className="mt-0.5 text-stone-600">
            Enviado el{" "}
            <LocalTime
              date={uploadedAt}
              options={{ day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }}
            />
            . Lo revisaremos y confirmaremos tu pago.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setReplacing(true)}>
          Reemplazar
        </Button>
      </div>
    );
  }

  return (
    <div>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/*"
        disabled={busy}
        className="peer sr-only"
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          // Permite volver a elegir el mismo archivo.
          event.target.value = "";
        }}
      />

      {selected ? (
        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selected.url}
            alt="Vista previa del comprobante"
            className="mx-auto max-h-80 rounded-lg bg-white object-contain shadow-sm"
          />
          <p className="mt-2 text-center text-xs text-stone-500">
            Revisa que se lea bien el monto y la fecha · {formatFileSize(selected.blob.size)}
          </p>
          <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" disabled={busy} onClick={() => inputRef.current?.click()}>
              Elegir otra imagen
            </Button>
            <Button disabled={busy} onClick={send}>
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Upload className="size-4" aria-hidden />
              )}
              {pending ? "Enviando…" : "Enviar comprobante"}
            </Button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void handleFile(event.dataTransfer.files[0]);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2",
            dragging
              ? "border-brand-500 bg-brand-50"
              : "border-stone-300 bg-white hover:border-brand-400 hover:bg-stone-50",
            busy && "pointer-events-none opacity-70",
          )}
        >
          {preparing ? (
            <Loader2 className="size-8 animate-spin text-brand-600" aria-hidden />
          ) : (
            <ImagePlus className="size-8 text-brand-600" aria-hidden />
          )}
          <span className="font-semibold text-stone-900">
            {preparing ? "Preparando la imagen…" : "Adjuntar captura del comprobante"}
          </span>
          <span className="text-sm text-stone-500">
            Toca para elegir una imagen
            <span className="max-lg:hidden">, arrástrala aquí o pégala con Ctrl+V</span>.
          </span>
          <span className="text-xs text-stone-400">Captura de pantalla o foto (JPG, PNG o WebP)</span>
        </label>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
      {replacing && !pending && (
        <button
          type="button"
          onClick={cancelReplace}
          className="mt-2 text-sm font-semibold text-stone-600 hover:text-stone-900 hover:underline"
        >
          Cancelar y mantener el comprobante anterior
        </button>
      )}
    </div>
  );
}
