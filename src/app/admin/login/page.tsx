import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoginForm } from "@/app/admin/login/login-form";
import { getCurrentUser } from "@/lib/auth/dal";
import { safeAdminPath } from "@/lib/auth/jwt";

export const metadata: Metadata = {
  title: "Ingresar al panel",
  robots: { index: false, follow: false },
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-gradient-to-br from-cheese-100 via-cream to-brand-100 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <span
            className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-600 text-3xl shadow-sm"
            aria-hidden
          >
            🍕
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight">
            Panel de administración
          </h1>
          <p className="mt-1 text-stone-600">Ingresa con tu cuenta para gestionar la tienda.</p>
        </div>
        <div className="mt-8 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <Suspense fallback={<div className="h-64" aria-hidden />}>
            <LoginContent searchParams={searchParams} />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="font-semibold text-stone-600 hover:text-stone-900">
            ← Volver a la tienda
          </Link>
        </p>
      </div>
    </main>
  );
}

async function LoginContent({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const { next } = await searchParams;
  const nextPath = safeAdminPath(typeof next === "string" ? next : undefined);

  // Si ya hay una sesión válida, no hace falta volver a ingresar.
  if (await getCurrentUser()) redirect(nextPath);

  return <LoginForm next={nextPath} />;
}
