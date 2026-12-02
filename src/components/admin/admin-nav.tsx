"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ADMIN_NAV } from "@/components/admin/nav-items";
import type { SessionRole } from "@/lib/auth/jwt";
import { cn } from "@/lib/utils";

export function AdminNav({
  role,
  pendingOrders,
  onNavigate,
}: {
  role: SessionRole;
  pendingOrders: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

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
              {items.map(({ href, label, icon: Icon, showPendingBadge }) => {
                const active = isActive(href);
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
