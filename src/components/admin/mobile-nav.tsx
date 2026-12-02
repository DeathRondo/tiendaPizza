"use client";

import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";

import { AdminNav, type NavCategory } from "@/components/admin/admin-nav";
import { Drawer } from "@/components/ui/drawer";
import type { SessionRole } from "@/lib/auth/jwt";

/** Barra superior del panel en móviles, con el menú en un panel lateral. */
export function MobileAdminNav({
  role,
  pendingOrders,
  categories,
  storeName,
  footer,
}: {
  role: SessionRole;
  pendingOrders: number;
  categories: NavCategory[];
  storeName: string;
  footer: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-stone-200 bg-white/95 px-4 backdrop-blur lg:hidden print:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex size-10 items-center justify-center rounded-xl text-stone-700 hover:bg-stone-100"
        aria-label="Abrir menú"
      >
        <Menu className="size-5" />
      </button>
      <span className="truncate font-display text-lg font-bold">{storeName}</span>
      {pendingOrders > 0 && (
        <span className="ml-auto rounded-full bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">
          {pendingOrders} nuevo{pendingOrders === 1 ? "" : "s"}
        </span>
      )}
      <Drawer open={open} onClose={() => setOpen(false)} title="Menú" side="left" className="max-w-xs">
        <div className="flex h-full flex-col justify-between gap-6 p-4">
          <AdminNav
            role={role}
            pendingOrders={pendingOrders}
            categories={categories}
            onNavigate={() => setOpen(false)}
          />
          {footer}
        </div>
      </Drawer>
    </div>
  );
}
