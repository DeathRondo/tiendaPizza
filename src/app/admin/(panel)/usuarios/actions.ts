"use server";

import { refresh } from "next/cache";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { createUserSchema, resetPasswordSchema, updateUserSchema } from "@/lib/admin/schemas";
import { requireAdmin } from "@/lib/auth/dal";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db";

export async function createUser(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = createUserSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const { name, email, password, role } = parsed.data;
  if (await prisma.user.findUnique({ where: { email } })) {
    return { ok: false, error: "Revisa los campos marcados.", fieldErrors: { email: "Ya existe un usuario con ese correo." } };
  }

  await prisma.user.create({
    data: { name, email, role, passwordHash: await hashPassword(password) },
  });
  refresh();
  return { ok: true, message: `Usuario ${name} creado` };
}

export async function updateUser(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const currentUser = await requireAdmin();
  const parsed = updateUserSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const { id, name, role, isActive } = parsed.data;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return { ok: false, error: "El usuario no existe." };

  if (id === currentUser.id && (role !== "ADMIN" || !isActive)) {
    return { ok: false, error: "No puedes quitarte el rol de administrador ni desactivar tu propia cuenta." };
  }

  // Siempre debe quedar al menos un administrador activo.
  const losesAdmin = user.role === "ADMIN" && user.isActive && (role !== "ADMIN" || !isActive);
  if (losesAdmin) {
    const otherAdmins = await prisma.user.count({
      where: { role: "ADMIN", isActive: true, id: { not: id } },
    });
    if (otherAdmins === 0) return { ok: false, error: "Debe quedar al menos un administrador activo." };
  }

  await prisma.user.update({
    where: { id },
    data: {
      name,
      role,
      isActive,
      // Al cambiar el rol o desactivar la cuenta, se cierran sus sesiones abiertas.
      ...((role !== user.role || isActive !== user.isActive) && { sessionVersion: { increment: 1 } }),
    },
  });
  refresh();
  return { ok: true, message: "Usuario actualizado" };
}

export async function resetUserPassword(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = resetPasswordSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const updated = await prisma.user.updateMany({
    where: { id: parsed.data.id },
    data: {
      passwordHash: await hashPassword(parsed.data.password),
      sessionVersion: { increment: 1 },
    },
  });
  if (updated.count === 0) return { ok: false, error: "El usuario no existe." };

  refresh();
  return { ok: true, message: "Contraseña actualizada. Sus sesiones abiertas se cerraron." };
}
