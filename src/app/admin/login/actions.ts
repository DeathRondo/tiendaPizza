"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { safeAdminPath } from "@/lib/auth/jwt";
import { verifyPassword } from "@/lib/auth/password";
import { loginRateLimiter } from "@/lib/auth/rate-limit";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export type LoginState = { error?: string; email?: string };

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 120);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const next = safeAdminPath(String(formData.get("next") ?? ""));

  if (!email || !password) return { error: "Ingresa tu correo y tu contraseña.", email };

  // Límite de intentos por IP y por correo.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const keys = [`ip:${ip}`, `email:${email}`];
  const wait = Math.max(...keys.map((key) => loginRateLimiter.retryAfter(key)));
  if (wait > 0) {
    return {
      error: `Demasiados intentos fallidos. Intenta de nuevo en ${Math.ceil(wait / 60)} min.`,
      email,
    };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  // Siempre se compara un hash (aunque el usuario no exista) para no revelar qué correos existen.
  const passwordMatches = await verifyPassword(password, user?.passwordHash);

  if (!user || !passwordMatches || !user.isActive) {
    keys.forEach((key) => loginRateLimiter.registerFailure(key));
    return {
      error:
        user && passwordMatches && !user.isActive
          ? "Tu cuenta está desactivada. Habla con un administrador."
          : "Correo o contraseña incorrectos.",
      email,
    };
  }

  keys.forEach((key) => loginRateLimiter.reset(key));
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession({ userId: user.id, role: user.role, version: user.sessionVersion });
  redirect(next);
}
