import { describe, expect, it } from "vitest";

import {
  addDaysInTimeZone,
  dayKeyInTimeZone,
  getTimeZoneOffset,
  isValidTimeZone,
  startOfDayInTimeZone,
} from "@/lib/time";

describe("zonas horarias", () => {
  it("valida nombres IANA", () => {
    expect(isValidTimeZone("America/Lima")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
  });

  it("calcula el desfase respecto de UTC", () => {
    const date = new Date("2026-12-01T12:00:00Z");
    expect(getTimeZoneOffset(date, "UTC")).toBe(0);
    expect(getTimeZoneOffset(date, "America/Lima")).toBe(-5 * 60 * 60 * 1000);
    expect(getTimeZoneOffset(date, "Europe/Madrid")).toBe(1 * 60 * 60 * 1000);
  });

  it("encuentra el inicio del día local", () => {
    // 2 de diciembre 03:00 UTC = 1 de diciembre 22:00 en Lima
    const date = new Date("2026-12-02T03:00:00Z");
    expect(startOfDayInTimeZone(date, "America/Lima").toISOString()).toBe("2026-12-01T05:00:00.000Z");
    expect(startOfDayInTimeZone(date, "UTC").toISOString()).toBe("2026-12-02T00:00:00.000Z");
  });

  it("devuelve la clave del día en la zona de la tienda", () => {
    const date = new Date("2026-12-02T03:00:00Z");
    expect(dayKeyInTimeZone(date, "America/Lima")).toBe("2026-12-01");
    expect(dayKeyInTimeZone(date, "Asia/Tokyo")).toBe("2026-12-02");
  });

  it("suma días respetando el cambio de horario", () => {
    // En Madrid el horario de verano termina el 25/10/2026: ese día dura 25 horas.
    const start = startOfDayInTimeZone(new Date("2026-10-24T12:00:00Z"), "Europe/Madrid");
    expect(start.toISOString()).toBe("2026-10-23T22:00:00.000Z");
    const next = addDaysInTimeZone(start, 2, "Europe/Madrid");
    expect(next.toISOString()).toBe("2026-10-25T23:00:00.000Z");
    expect(dayKeyInTimeZone(next, "Europe/Madrid")).toBe("2026-10-26");
  });
});
