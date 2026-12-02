"use client";

import { Loader2 } from "lucide-react";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button, buttonStyles } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { ActionState } from "@/lib/admin/action-state";

/**
 * Botón que abre un formulario en una ventana modal. El formulario llama a una
 * Server Action; si responde `ok`, se cierra y muestra un aviso.
 * `children` recibe el estado para mostrar los errores de cada campo.
 */
export function FormDialog({
  trigger,
  title,
  description,
  action,
  submitLabel = "Guardar",
  children,
}: {
  trigger: { label: ReactNode; variant?: "primary" | "outline" | "ghost"; size?: "sm" | "md"; ariaLabel?: string };
  title: string;
  description?: ReactNode;
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel?: string;
  children: (state: ActionState) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (result.ok) {
        // Dentro de una transición: se cierra junto con la actualización de la página.
        startTransition(() => setOpen(false));
        toast.success(result.message ?? "Cambios guardados");
        return {};
      }
      if (result.error && !result.fieldErrors) toast.error(result.error);
      return result;
    },
    {},
  );

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFormKey((key) => key + 1); // Formulario limpio cada vez que se abre.
          setOpen(true);
        }}
        aria-label={trigger.ariaLabel}
        className={buttonStyles({ variant: trigger.variant ?? "primary", size: trigger.size ?? "md" })}
      >
        {trigger.label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} description={description}>
        {/* onSubmit en vez de action: React no vacía los campos si hay errores de validación. */}
        <form
          key={formKey}
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            startTransition(() => formAction(formData));
          }}
          className="space-y-4"
          noValidate
        >
          {children(state)}
          {state.error && state.fieldErrors && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
              {state.error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {submitLabel}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
