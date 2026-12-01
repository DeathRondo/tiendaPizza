"use client";

import { KeyRound, Pencil, UserPlus } from "lucide-react";

import { createUser, resetUserPassword, updateUser } from "@/app/admin/(panel)/usuarios/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { TextField, inputStyles } from "@/components/ui/field";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/constants";

type Role = "ADMIN" | "STAFF";
type UserSummary = { id: number; name: string; email: string; role: Role; isActive: boolean };

const ROLE_HELP = "Admin: acceso total. Staff: dashboard y pedidos.";
const PASSWORD_HINT = `Mínimo ${MIN_PASSWORD_LENGTH} caracteres.`;

export function CreateUserDialog() {
  return (
    <FormDialog
      trigger={{ label: <><UserPlus className="size-4" aria-hidden /> Nuevo usuario</> }}
      title="Nuevo usuario"
      description={ROLE_HELP}
      action={createUser}
      submitLabel="Crear usuario"
    >
      {(state) => (
        <>
          <TextField label="Nombre" name="name" required maxLength={60} error={state.fieldErrors?.name} />
          <TextField label="Correo electrónico" name="email" type="email" required error={state.fieldErrors?.email} />
          <TextField
            label="Contraseña"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            error={state.fieldErrors?.password}
            hint={PASSWORD_HINT}
          />
          <RoleSelect defaultValue="STAFF" />
        </>
      )}
    </FormDialog>
  );
}

export function EditUserDialog({ user }: { user: UserSummary }) {
  return (
    <FormDialog
      trigger={{ label: <Pencil className="size-4" />, variant: "ghost", size: "sm", ariaLabel: `Editar a ${user.name}` }}
      title={`Editar a ${user.name}`}
      description={ROLE_HELP}
      action={updateUser}
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={user.id} />
          <TextField label="Nombre" name="name" defaultValue={user.name} required maxLength={60} error={state.fieldErrors?.name} />
          <RoleSelect defaultValue={user.role} />
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="isActive" defaultChecked={user.isActive} className="size-4 rounded accent-brand-600" />
            Cuenta activa
          </label>
        </>
      )}
    </FormDialog>
  );
}

export function ResetPasswordDialog({ user }: { user: UserSummary }) {
  return (
    <FormDialog
      trigger={{
        label: <KeyRound className="size-4" />,
        variant: "ghost",
        size: "sm",
        ariaLabel: `Cambiar la contraseña de ${user.name}`,
      }}
      title="Nueva contraseña"
      description={`Para ${user.email}. Se cerrarán sus sesiones abiertas.`}
      action={resetUserPassword}
      submitLabel="Cambiar contraseña"
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={user.id} />
          <TextField
            label="Nueva contraseña"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            error={state.fieldErrors?.password}
            hint={PASSWORD_HINT}
          />
        </>
      )}
    </FormDialog>
  );
}

function RoleSelect({ defaultValue }: { defaultValue: Role }) {
  return (
    <div>
      <label htmlFor="role" className="mb-1.5 block text-sm font-medium">
        Rol
      </label>
      <select id="role" name="role" defaultValue={defaultValue} className={inputStyles}>
        <option value="STAFF">Staff (pedidos)</option>
        <option value="ADMIN">Administrador (acceso total)</option>
      </select>
    </div>
  );
}
