"use client";

import { Loader2 } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { toast } from "sonner";

import { changeOwnPassword } from "@/app/admin/(panel)/perfil/actions";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import type { ActionState } from "@/lib/admin/action-state";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/constants";

export function PasswordForm() {
  const [formKey, setFormKey] = useState(0);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await changeOwnPassword(previous, formData);
      if (result.ok) {
        toast.success(result.message ?? "Contraseña actualizada");
        startTransition(() => setFormKey((key) => key + 1)); // Limpia el formulario.
        return {};
      }
      return result;
    },
    {},
  );

  return (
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
      <TextField
        label="Contraseña actual"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.currentPassword}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Nueva contraseña"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          error={state.fieldErrors?.newPassword}
          hint={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres.`}
        />
        <TextField
          label="Repite la nueva contraseña"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          error={state.fieldErrors?.confirmPassword}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Actualizar contraseña
      </Button>
    </form>
  );
}
