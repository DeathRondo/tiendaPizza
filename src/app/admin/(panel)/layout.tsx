import { ExternalLink, LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Toaster } from "sonner";

import { logout } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { MobileAdminNav } from "@/components/admin/mobile-nav";
import { StoreOpenToggle } from "@/components/admin/store-open-toggle";
import { requireUser, type AdminUser } from "@/lib/auth/dal";
import { getCategoriesForNav } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel" },
  robots: { index: false, follow: false },
};

/**
 * Layout del panel. La sesión se lee dentro de <Suspense> (requisito de Cache
 * Components): mientras se verifica, se muestra el esqueleto del panel.
 */
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <PanelShell>{children}</PanelShell>
    </Suspense>
  );
}

async function PanelShell({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [settings, pendingOrders, categories] = await Promise.all([
    getStoreSettingsFresh(),
    prisma.order.count({ where: { status: "PENDING" } }),
    // Solo los administradores ven "Agregar producto".
    user.role === "ADMIN" ? getCategoriesForNav() : [],
  ]);

  const footer = <SidebarFooter user={user} />;

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-stone-50 lg:grid lg:grid-cols-[272px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r border-stone-200 bg-white p-5 lg:flex print:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span
            className="flex size-9 items-center justify-center rounded-full bg-brand-600 text-lg"
            aria-hidden
          >
            🍕
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display font-bold">{settings.storeName}</span>
            <span className="block text-xs text-stone-500">Panel de administración</span>
          </span>
        </Link>
        <StoreOpenToggle isOpen={settings.isOpen} />
        <div className="flex-1">
          <AdminNav role={user.role} pendingOrders={pendingOrders} categories={categories} />
        </div>
        {footer}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileAdminNav
          role={user.role}
          pendingOrders={pendingOrders}
          categories={categories}
          storeName={settings.storeName}
          footer={
            <div className="space-y-4">
              <StoreOpenToggle isOpen={settings.isOpen} />
              {footer}
            </div>
          }
        />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}

function SidebarFooter({ user }: { user: AdminUser }) {
  return (
    <div className="space-y-3 border-t border-stone-200 pt-4">
      <div className="flex items-center gap-3">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-stone-900 text-sm font-bold text-white"
          aria-hidden
        >
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 text-sm">
          <span className="block truncate font-semibold">{user.name}</span>
          <span className="block truncate text-stone-500">
            {user.role === "ADMIN" ? "Administrador" : "Staff"} · {user.email}
          </span>
        </span>
      </div>
      <div className="flex gap-2">
        <Link
          href="/"
          target="_blank"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
        >
          <ExternalLink className="size-4" aria-hidden /> Ver tienda
        </Link>
        <form action={logout} className="flex-1">
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            <LogOut className="size-4" aria-hidden /> Salir
          </button>
        </form>
      </div>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex min-h-dvh flex-1 bg-stone-50 lg:grid lg:grid-cols-[272px_1fr]" aria-hidden>
      <div className="hidden border-r border-stone-200 bg-white lg:block" />
      <div className="w-full animate-pulse space-y-6 p-8">
        <div className="h-9 w-56 rounded-lg bg-stone-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-stone-200/70" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-stone-200/70" />
      </div>
    </div>
  );
}
