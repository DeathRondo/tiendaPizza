/**
 * Firma y verificación del token de sesión (JWT HS256 con `jose`).
 *
 * Este módulo no depende de React ni de next/headers, así lo puede usar tanto
 * el `proxy.ts` (verificación rápida de la cookie) como el servidor.
 */
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "pz_admin_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 días

export type SessionRole = "ADMIN" | "STAFF";

export type SessionPayload = {
  userId: number;
  role: SessionRole;
  /** Debe coincidir con User.sessionVersion; si cambia, la sesión deja de valer. */
  version: number;
};

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET no está configurada o es demasiado corta (mínimo 32 caracteres). " +
        "Ejecuta `npm run setup` o revisa tu archivo .env.",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT({ role: payload.role, v: payload.version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(payload.userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

/** Devuelve el contenido de la sesión, o `null` si el token falta, expiró o fue alterado. */
export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    const role = payload.role;
    const version = payload.v;
    if (!Number.isSafeInteger(userId) || userId <= 0) return null;
    if (role !== "ADMIN" && role !== "STAFF") return null;
    if (typeof version !== "number") return null;
    return { userId, role, version };
  } catch {
    return null;
  }
}

/**
 * Solo permite redirigir a rutas internas del panel (evita "open redirects"
 * como `?next=https://sitio-malicioso.com`).
 */
export function safeAdminPath(path: string | null | undefined, fallback = "/admin") {
  if (!path || !path.startsWith("/admin") || path.startsWith("//") || path.includes("\\")) {
    return fallback;
  }
  if (path.startsWith("/admin/login")) return fallback;
  return path;
}
