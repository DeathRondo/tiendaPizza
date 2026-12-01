/**
 * Utilidades de fechas por zona horaria (sin dependencias).
 *
 * El servidor puede correr en UTC mientras la tienda está en otra zona; para
 * que "hoy" en el dashboard sea el día de la tienda, calculamos los límites de
 * cada día en su zona horaria.
 */

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getPartsFormatter(timeZone: string) {
  let formatter = partsFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

/** ¿Es una zona horaria IANA válida? ("America/Lima" → true) */
export function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Diferencia (ms) entre la hora local de la zona y UTC en ese instante. */
export function getTimeZoneOffset(date: Date, timeZone: string) {
  const parts = getPartsFormatter(timeZone).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Instante (UTC) en que empieza el día de `date` en la zona horaria dada. */
export function startOfDayInTimeZone(date: Date, timeZone: string) {
  const offset = getTimeZoneOffset(date, timeZone);
  const local = new Date(date.getTime() + offset);
  const localMidnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  // Se recalcula el desfase en la medianoche por si hubo cambio de horario ese día.
  const guess = localMidnight - offset;
  return new Date(localMidnight - getTimeZoneOffset(new Date(guess), timeZone));
}

/** Suma días calendario en la zona horaria (respeta los cambios de horario). */
export function addDaysInTimeZone(dayStart: Date, days: number, timeZone: string) {
  const shifted = new Date(dayStart.getTime() + days * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000);
  return startOfDayInTimeZone(shifted, timeZone);
}

/** Clave del día en la zona horaria: "2026-12-01". */
export function dayKeyInTimeZone(date: Date, timeZone: string) {
  const parts = getPartsFormatter(timeZone).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
