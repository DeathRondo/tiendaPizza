import {
  BadgeDollarSign,
  CircleDot,
  CirclePlus,
  ClipboardList,
  LayoutDashboard,
  Leaf,
  Pizza,
  Ruler,
  Settings,
  Tags,
  TicketPercent,
  UserRound,
  Users,
} from "lucide-react";

import type { SessionRole } from "@/lib/auth/jwt";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  /** Roles que ven el enlace (sin definir = todos). */
  roles?: SessionRole[];
  /** Muestra el contador de pedidos pendientes. */
  showPendingBadge?: boolean;
  /** Rutas bajo `href` que no marcan este enlace como activo. */
  exclude?: string[];
  /** Despliega un submenú con las categorías (enlaces a `href?categoria=ID`). */
  categorySubmenu?: boolean;
};

export const ADMIN_NAV: { title?: string; items: AdminNavItem[] }[] = [
  {
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList, showPendingBadge: true },
    ],
  },
  {
    title: "Catálogo",
    items: [
      {
        href: "/admin/productos",
        label: "Productos",
        icon: Pizza,
        roles: ["ADMIN"],
        exclude: ["/admin/productos/nuevo"],
      },
      {
        href: "/admin/productos/nuevo",
        label: "Agregar producto",
        icon: CirclePlus,
        roles: ["ADMIN"],
        categorySubmenu: true,
      },
      { href: "/admin/precios", label: "Precios", icon: BadgeDollarSign, roles: ["ADMIN"] },
      { href: "/admin/categorias", label: "Categorías", icon: Tags, roles: ["ADMIN"] },
      { href: "/admin/tamanos", label: "Tamaños", icon: Ruler, roles: ["ADMIN"] },
      { href: "/admin/masas", label: "Masas", icon: CircleDot, roles: ["ADMIN"] },
      { href: "/admin/ingredientes", label: "Ingredientes", icon: Leaf, roles: ["ADMIN"] },
      { href: "/admin/cupones", label: "Cupones", icon: TicketPercent, roles: ["ADMIN"] },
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
