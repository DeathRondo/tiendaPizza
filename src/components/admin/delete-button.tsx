"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { ConfirmButton } from "@/components/admin/confirm-button";

/** Botón de borrar con confirmación (la acción ya viene ligada al registro). */
export function DeleteButton({
  itemName,
  action,
  description,
  successMessage = "Eliminado",
  withLabel = false,
  redirectTo,
}: {
  itemName: string;
  action: () => Promise<{ ok: boolean; error?: string }>;
  description?: ReactNode;
  successMessage?: string;
  withLabel?: boolean;
  /** Página a la que ir después de eliminar (ej. desde la pantalla de edición). */
  redirectTo?: string;
}) {
  const router = useRouter();
  return (
    <ConfirmButton
      label={
        <>
          <Trash2 className="size-4" aria-hidden />
          {withLabel && "Eliminar"}
        </>
      }
      variant="ghost"
      size={withLabel ? "md" : "sm"}
      ariaLabel={`Eliminar ${itemName}`}
      title={`¿Eliminar "${itemName}"?`}
      description={description ?? "Esta acción no se puede deshacer."}
      confirmLabel="Sí, eliminar"
      successMessage={successMessage}
      onConfirm={async () => {
        const result = await action();
        if (result.ok && redirectTo) router.push(redirectTo);
        return result;
      }}
    />
  );
}
