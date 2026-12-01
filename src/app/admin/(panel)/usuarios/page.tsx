import type { Metadata } from "next";
import { Suspense } from "react";

import {
  CreateUserDialog,
  EditUserDialog,
  ResetPasswordDialog,
} from "@/app/admin/(panel)/usuarios/user-dialogs";
import { PageHeader } from "@/components/admin/page-header";
import { LocalTime } from "@/components/local-time";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/dal";
import { getUsers } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Usuarios" };

export default function UsersPage() {
  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Cuentas con acceso al panel."
        actions={<CreateUserDialog />}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <UsersTable />
      </Suspense>
    </>
  );
}

async function UsersTable() {
  const currentUser = await requireAdmin();
  const users = await getUsers();

  return (
    <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-xs">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold tracking-wide text-stone-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">Usuario</th>
            <th scope="col" className="px-4 py-3">Rol</th>
            <th scope="col" className="px-4 py-3">Estado</th>
            <th scope="col" className="px-4 py-3">Último acceso</th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {users.map((user) => (
            <tr key={user.id} className={user.isActive ? "" : "text-stone-400"}>
              <td className="px-4 py-3">
                <span className="block font-semibold">
                  {user.name}{" "}
                  {user.id === currentUser.id && <span className="font-normal text-stone-500">(tú)</span>}
                </span>
                <span className="text-xs text-stone-500">{user.email}</span>
              </td>
              <td className="px-4 py-3">
                <Badge variant={user.role === "ADMIN" ? "brand" : "neutral"}>
                  {user.role === "ADMIN" ? "Administrador" : "Staff"}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <Badge variant={user.isActive ? "basil" : "outline"}>
                  {user.isActive ? "Activo" : "Inactivo"}
                </Badge>
              </td>
              <td className="px-4 py-3 text-stone-600">
                {user.lastLoginAt ? (
                  <LocalTime
                    date={user.lastLoginAt.toISOString()}
                    options={{ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }}
                  />
                ) : (
                  "Nunca"
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <EditUserDialog user={user} />
                  <ResetPasswordDialog user={user} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
