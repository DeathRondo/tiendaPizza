"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useState } from "react";

import { ADMIN_NAV, type AdminNavItem } from "@/components/admin/nav-items";
import type { SessionRole } from "@/lib/auth/jwt";
import { cn } from "@/lib/utils";

export type NavCategory = { id: number; name: string; isActive: boolean };

export function AdminNav({
  role,
  pendingOrders,
  categories,
  onNavigate,
}: {
  role: SessionRole;
  pendingOrders: number;
  /** Para el submenú "Agregar producto". */
  categories: NavCategory[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = ({ href, exclude }: AdminNavItem) => {
    if (href === "/admin") return pathname === "/admin";
    if (exclude?.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav aria-label="Panel" className="space-y-6">
      {ADMIN_NAV.map((group, index) => {
        const items = group.items.filter((item) => !item.roles || item.roles.includes(role));
        if (items.length === 0) return null;
        return (
          <div key={group.title ?? index}>
            {group.title && (
              <p className="mb-2 px-3 text-xs font-semibold tracking-wide text-stone-400 uppercase">
                {group.title}
              </p>
            )}
            <ul className="space-y-1">
              {items.map((item) => {
                if (item.categorySubmenu) {
                  return (
                    <CategorySubmenu key={item.href} item={item} categories={categories} onNavigate={onNavigate} />
                  );
                }
                const { href, label, icon: Icon, showPendingBadge } = item;
                const active = isActive(item);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-stone-900 text-white"
                          : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
                      )}
                    >
                      <Icon className="size-4.5 shrink-0" aria-hidden />
                      <span className="flex-1">{label}</span>
                      {showPendingBadge && pendingOrders > 0 && (
                        <span
                          className={cn(
                            "min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold",
                            active ? "bg-white text-stone-900" : "bg-brand-600 text-white",
                          )}
                          aria-label={`${pendingOrders} pedidos pendientes`}
                        >
                          {pendingOrders}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

/**
 * "Agregar producto": al tocarlo se despliegan las categorías y cada una abre
 * el formulario de nuevo producto con esa categoría ya elegida.
 */
function CategorySubmenu({
  item,
  categories,
  onNavigate,
}: {
  item: AdminNavItem;
  categories: NavCategory[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onPage = pathname === item.href;
  const currentCategory = onPage ? searchParams.get("categoria") : null;
  const submenuId = useId();
  const Icon = item.icon;

  // Abierto al estar en "Nuevo producto"; se abre solo al llegar ahí desde otro enlace.
  const [open, setOpen] = useState(onPage);
  const [wasOnPage, setWasOnPage] = useState(onPage);
  if (onPage !== wasOnPage) {
    setWasOnPage(onPage);
    if (onPage) setOpen(true);
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={submenuId}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
          onPage ? "bg-stone-100 text-stone-900" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
        )}
      >
        <Icon className="size-4.5 shrink-0" aria-hidden />
        <span className="flex-1 text-left">{item.label}</span>
        <ChevronDown
          className={cn("size-4 text-stone-400 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <ul id={submenuId} aria-label="Categorías" className="mt-1 ml-5 space-y-0.5 border-l border-stone-200 pl-3">
          {categories.length === 0 && (
            <li>
              <Link
                href="/admin/categorias"
                onClick={onNavigate}
                className="block rounded-lg px-3 py-1.5 text-sm text-stone-500 hover:bg-stone-100 hover:text-stone-900"
              >
                Primero crea una categoría
              </Link>
            </li>
          )}
          {categories.map((category) => {
            const active = currentCategory === String(category.id);
            return (
              <li key={category.id}>
                <Link
                  href={`${item.href}?categoria=${category.id}`}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-stone-900 font-semibold text-white"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
                  )}
                >
                  <span className="truncate">{category.name}</span>
                  {!category.isActive && (
                    <span
                      className={cn(
                        "text-[10px] font-medium tracking-wide uppercase",
                        active ? "text-white/70" : "text-stone-400",
                      )}
                    >
                      Oculta
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
