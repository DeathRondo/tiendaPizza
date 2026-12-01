import { beforeAll, describe, expect, it } from "vitest";

import { safeAdminPath, signSession, verifySession } from "@/lib/auth/jwt";
import { createRateLimiter } from "@/lib/auth/rate-limit";

beforeAll(() => {
  process.env.AUTH_SECRET = "clave-de-prueba-con-mas-de-treinta-y-dos-caracteres";
});

describe("sesión JWT", () => {
  it("firma y verifica el contenido de la sesión", async () => {
    const token = await signSession({ userId: 7, role: "ADMIN", version: 2 });
    expect(await verifySession(token)).toEqual({ userId: 7, role: "ADMIN", version: 2 });
  });

  it("rechaza tokens alterados, vacíos o firmados con otra clave", async () => {
    const token = await signSession({ userId: 7, role: "STAFF", version: 0 });
    const tampered = token.slice(0, -2) + (token.endsWith("aa") ? "bb" : "aa");
    expect(await verifySession(tampered)).toBeNull();
    expect(await verifySession(undefined)).toBeNull();

    process.env.AUTH_SECRET = "otra-clave-distinta-tambien-de-mas-de-32-caracteres";
    expect(await verifySession(token)).toBeNull();
    process.env.AUTH_SECRET = "clave-de-prueba-con-mas-de-treinta-y-dos-caracteres";
  });

  it("exige una AUTH_SECRET de al menos 32 caracteres", async () => {
    process.env.AUTH_SECRET = "corta";
    await expect(signSession({ userId: 1, role: "ADMIN", version: 0 })).rejects.toThrow(
      /AUTH_SECRET/,
    );
    process.env.AUTH_SECRET = "clave-de-prueba-con-mas-de-treinta-y-dos-caracteres";
  });
});

describe("safeAdminPath", () => {
  it("permite solo rutas internas del panel", () => {
    expect(safeAdminPath("/admin/pedidos?estado=PENDING")).toBe("/admin/pedidos?estado=PENDING");
    expect(safeAdminPath("https://malicioso.com")).toBe("/admin");
    expect(safeAdminPath("//malicioso.com/admin")).toBe("/admin");
    expect(safeAdminPath("/admin\\..\\otro")).toBe("/admin");
    expect(safeAdminPath("/admin/login")).toBe("/admin");
    expect(safeAdminPath("/checkout")).toBe("/admin");
    expect(safeAdminPath(null)).toBe("/admin");
  });
});

describe("límite de intentos", () => {
  it("bloquea tras superar los fallos permitidos y se libera al vencer la ventana", () => {
    const limiter = createRateLimiter({ maxFailures: 3, windowMs: 60_000 });
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) limiter.registerFailure("a@b.com", t0);
    expect(limiter.retryAfter("a@b.com", t0 + 1_000)).toBe(59);
    expect(limiter.retryAfter("otro@b.com", t0)).toBe(0);
    expect(limiter.retryAfter("a@b.com", t0 + 60_001)).toBe(0);
  });

  it("se reinicia tras un login correcto", () => {
    const limiter = createRateLimiter({ maxFailures: 1, windowMs: 60_000 });
    limiter.registerFailure("x", 0);
    expect(limiter.retryAfter("x", 1)).toBeGreaterThan(0);
    limiter.reset("x");
    expect(limiter.retryAfter("x", 1)).toBe(0);
  });
});
