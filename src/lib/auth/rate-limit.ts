/**
 * Límite de intentos fallidos (en memoria) para frenar ataques de fuerza bruta
 * al login. En un despliegue con varias instancias cada una lleva su propia
 * cuenta; para algo más estricto se puede mover a Redis o a la base de datos.
 */

type Entry = { failures: number; resetAt: number };

export type RateLimitOptions = { maxFailures: number; windowMs: number };

export const LOGIN_RATE_LIMIT: RateLimitOptions = { maxFailures: 5, windowMs: 15 * 60 * 1000 };

export function createRateLimiter(options: RateLimitOptions = LOGIN_RATE_LIMIT) {
  const entries = new Map<string, Entry>();

  function current(key: string, now: number) {
    const entry = entries.get(key);
    if (entry && entry.resetAt <= now) {
      entries.delete(key);
      return undefined;
    }
    return entry;
  }

  return {
    /** Segundos que faltan para poder reintentar, o 0 si está permitido. */
    retryAfter(key: string, now = Date.now()) {
      const entry = current(key, now);
      if (!entry || entry.failures < options.maxFailures) return 0;
      return Math.ceil((entry.resetAt - now) / 1000);
    },
    registerFailure(key: string, now = Date.now()) {
      const entry = current(key, now);
      if (entry) entry.failures += 1;
      else entries.set(key, { failures: 1, resetAt: now + options.windowMs });
    },
    reset(key: string) {
      entries.delete(key);
    },
  };
}

/** Limitador compartido por el proceso para el login del panel. */
export const loginRateLimiter = createRateLimiter();
