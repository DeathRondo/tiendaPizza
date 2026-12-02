import { ClipboardList, LayoutDashboard, Settings, UserRound, Users } from "lucide-react";

import type { SessionRole } from "@/lib/auth/jwt";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  /** Roles que ven el enlace (sin definir = todos). */
  roles?: SessionRole[];
  /** Muestra el contador de pedidos pendientes. */
  showPendingBadge?: boolean;
};

export const ADMIN_NAV: { title?: string; items: AdminNavItem[] }[] = [
  {
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList, showPendingBadge: true },
    ],
  },
  {
    title: "Administración",
    items: [
      { href: "/admin/configuracion", label: "Configuración", icon: Settings, roles: ["ADMIN"] },
      { href: "/admin/usuarios", label: "Usuarios", icon: Users, roles: ["ADMIN"] },
    ],
  },
  {
    title: "Cuenta",
    items: [{ href: "/admin/perfil", label: "Mi perfil", icon: UserRound }],
  },
];
