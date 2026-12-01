"use client";

/**
 * Muestra una fecha/hora en la zona horaria del navegador del visitante.
 * El servidor puede estar en otra zona horaria (ej. UTC), por eso se formatea
 * en el cliente; `suppressHydrationWarning` evita el aviso por la diferencia.
 */
export function LocalTime({
  date,
  options = { hour: "2-digit", minute: "2-digit" },
  locale = "es",
}: {
  date: string | Date;
  options?: Intl.DateTimeFormatOptions;
  locale?: string;
}) {
  const value = typeof date === "string" ? new Date(date) : date;
  return (
    <time dateTime={value.toISOString()} suppressHydrationWarning>
      {new Intl.DateTimeFormat(locale, options).format(value)}
    </time>
  );
}
