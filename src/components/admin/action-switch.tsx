"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";

type Result = { ok: boolean; error?: string };

/**
 * Interruptor que guarda al instante llamando a una Server Action (con la
 * acción ya ligada al registro, ej. `toggleAvailability.bind(null, id)`).
 * Muestra el cambio de inmediato (optimista) y lo revierte si falla.
 */
export function ActionSwitch({
  checked,
  action,
  label,
  messages,
}: {
  checked: boolean;
  action: (value: boolean) => Promise<Result>;
  label: string;
  /** Avisos al activar/desactivar (texto: se puede pasar desde un Server Component). */
  messages?: { on: string; off: string };
}) {
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [pending, startTransition] = useTransition();

  return (
    <Switch
      size="sm"
      checked={optimistic}
      disabled={pending}
      label={label}
      onCheckedChange={(value) =>
        startTransition(async () => {
          setOptimistic(value);
          const result = await action(value);
          if (!result.ok) toast.error(result.error ?? "No se pudo guardar el cambio");
          else if (messages) toast.success(value ? messages.on : messages.off);
        })
      }
    />
  );
}
