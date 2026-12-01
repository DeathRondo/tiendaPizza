"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

/** Botón que pide confirmación antes de ejecutar una acción (borrar, cancelar...). */
export function ConfirmButton({
  label,
  title,
  description,
  confirmLabel = "Confirmar",
  successMessage,
  onConfirm,
  variant = "outline",
  size = "md",
  ariaLabel,
}: {
  label: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  successMessage?: string;
  onConfirm: () => Promise<{ ok: boolean; error?: string } | void>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)} aria-label={ariaLabel}>
        {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} description={description}>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Volver
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await onConfirm();
                if (result && !result.ok) {
                  toast.error(result.error ?? "No se pudo completar la acción");
                  return;
                }
                setOpen(false);
                if (successMessage) toast.success(successMessage);
              })
            }
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {confirmLabel}
          </Button>
        </div>
      </Modal>
    </>
  );
}
