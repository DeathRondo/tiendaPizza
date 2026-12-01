import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import type { SessionRole } from "@/lib/auth/jwt";
import { readSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

/**
 * Capa de acceso (Data Access Layer): el único lugar que decide quién es el
 * usuario actual. Verifica la cookie Y la base de datos en cada petición, así
 * un usuario desactivado o con la contraseña cambiada pierde el acceso al
 * instante. `cache()` evita repetir la consulta dentro de una misma petición.
 */

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: SessionRole;
};

export const getCurrentUser = cache(async (): Promise<AdminUser | null> => {
  const session = await readSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, isActive: true, sessionVersion: true },
  });
  if (!user || !user.isActive || user.sessionVersion !== session.version) return null;

  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

/**
 * Exige un usuario con sesión (y opcionalmente un rol). Úsalo en páginas del
 * panel y al inicio de CADA Server Action: las acciones son endpoints públicos.
 */
export async function requireUser(allowedRoles?: SessionRole[]): Promise<AdminUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (allowedRoles && !allowedRoles.includes(user.role)) redirect("/admin");
  return user;
}

export const requireAdmin = () => requireUser(["ADMIN"]);
