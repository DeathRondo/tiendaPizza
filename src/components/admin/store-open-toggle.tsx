"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { setStoreOpen } from "@/app/admin/actions";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/** Interruptor rápido para abrir/cerrar la tienda a nuevos pedidos. */
export function StoreOpenToggle({ isOpen }: { isOpen: boolean }) {
  const [optimisticOpen, setOptimisticOpen] = useOptimistic(isOpen);
  const [pending, startTransition] = useTransition();

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-sm",
        optimisticOpen ? "bg-basil-50 text-basil-700" : "bg-stone-100 text-stone-600",
      )}
    >
      <span className="flex items-center gap-2 font-semibold">
        <span
          className={cn(
            "size-2 rounded-full",
            optimisticOpen ? "animate-pulse bg-basil-500" : "bg-stone-400",
          )}
          aria-hidden
        />
        {optimisticOpen ? "Tienda abierta" : "Tienda cerrada"}
      </span>
      <Switch
        checked={optimisticOpen}
        disabled={pending}
        label="Recibir pedidos"
        onCheckedChange={(next) =>
          startTransition(async () => {
            setOptimisticOpen(next);
            try {
              await setStoreOpen(next);
              toast.success(next ? "La tienda está abierta" : "La tienda está cerrada");
            } catch {
              toast.error("No se pudo cambiar el estado de la tienda");
            }
          })
        }
      />
    </div>
  );
}
