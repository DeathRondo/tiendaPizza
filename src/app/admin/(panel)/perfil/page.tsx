import type { Metadata } from "next";
import { Suspense } from "react";

import { PasswordForm } from "@/app/admin/(panel)/perfil/password-form";
import { Card, PageHeader } from "@/components/admin/page-header";
import { requireUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Mi perfil" };

export default function ProfilePage() {
  return (
    <div className="max-w-2xl">
      <PageHeader title="Mi perfil" />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}

async function ProfileContent() {
  const user = await requireUser();
  return (
    <div className="space-y-6">
      <Card title="Tu cuenta">
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-stone-500">Nombre</dt>
            <dd className="font-medium">{user.name}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Correo</dt>
            <dd className="font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Rol</dt>
            <dd className="font-medium">{user.role === "ADMIN" ? "Administrador" : "Staff"}</dd>
          </div>
        </dl>
      </Card>
      <Card title="Cambiar contraseña" description="Se cerrará tu sesión en los demás dispositivos.">
        <PasswordForm />
      </Card>
    </div>
  );
}
