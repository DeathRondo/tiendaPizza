"use server";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { changePasswordSchema } from "@/lib/admin/schemas";
import { requireUser } from "@/lib/auth/dal";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

/** Cambia la contraseña propia y cierra las sesiones abiertas en otros dispositivos. */
export async function changeOwnPassword(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const currentUser = await requireUser();
  const parsed = changePasswordSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const user = await prisma.user.findUnique({ where: { id: currentUser.id } });
  if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    return {
      ok: false,
      error: "Revisa los campos marcados.",
      fieldErrors: { currentPassword: "La contraseña actual no es correcta." },
    };
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(parsed.data.newPassword),
      sessionVersion: { increment: 1 },
    },
  });
  // Nueva sesión para este dispositivo (las demás quedan invalidadas).
  await createSession({ userId: updated.id, role: updated.role, version: updated.sessionVersion });
  return { ok: true, message: "Contraseña actualizada" };
}
