/**
 * Utilidades de dinero.
 *
 * Todos los montos se manejan como enteros en centavos (1299 = 12,99) para
 * evitar errores de punto flotante. Solo se convierten a decimales al mostrar.
 */

export type MoneyFormat = {
  currency: string;
  locale: string;
};

export const DEFAULT_MONEY_FORMAT: MoneyFormat = {
  currency: "USD",
  locale: "es-US",
};

/** Monedas sugeridas en la configuración de la tienda, con su locale recomendado. */
export const CURRENCY_OPTIONS = [
  { currency: "USD", locale: "es-US", label: "Dólar estadounidense (USD)" },
  { currency: "MXN", locale: "es-MX", label: "Peso mexicano (MXN)" },
  { currency: "ARS", locale: "es-AR", label: "Peso argentino (ARS)" },
  { currency: "CLP", locale: "es-CL", label: "Peso chileno (CLP)" },
  { currency: "COP", locale: "es-CO", label: "Peso colombiano (COP)" },
  { currency: "PEN", locale: "es-PE", label: "Sol peruano (PEN)" },
  { currency: "UYU", locale: "es-UY", label: "Peso uruguayo (UYU)" },
  { currency: "BOB", locale: "es-BO", label: "Boliviano (BOB)" },
  { currency: "PYG", locale: "es-PY", label: "Guaraní paraguayo (PYG)" },
  { currency: "GTQ", locale: "es-GT", label: "Quetzal guatemalteco (GTQ)" },
  { currency: "CRC", locale: "es-CR", label: "Colón costarricense (CRC)" },
  { currency: "DOP", locale: "es-DO", label: "Peso dominicano (DOP)" },
  { currency: "EUR", locale: "es-ES", label: "Euro (EUR)" },
] as const;

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter({ currency, locale }: MoneyFormat) {
  const key = `${locale}|${currency}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
    } catch {
      // Locale o moneda inválidos en la configuración: usamos el formato por defecto.
      formatter = new Intl.NumberFormat(DEFAULT_MONEY_FORMAT.locale, {
        style: "currency",
        currency: DEFAULT_MONEY_FORMAT.currency,
      });
    }
    formatterCache.set(key, formatter);
  }
  return formatter;
}

/** Formatea centavos como texto de moneda: 1299 → "$12.99". */
export function formatMoney(cents: number, format: MoneyFormat = DEFAULT_MONEY_FORMAT) {
  return getFormatter(format).format(cents / 100);
}

/** Cantidad de decimales que usa una moneda (USD → 2, CLP → 0). */
export function currencyDecimals(format: MoneyFormat = DEFAULT_MONEY_FORMAT) {
  return getFormatter(format).resolvedOptions().maximumFractionDigits ?? 2;
}

/**
 * Convierte el texto de un input ("12.50", "12,50", "1299") a centavos.
 * Devuelve `null` si el valor no es un número válido o es negativo.
 */
export function parseMoneyInput(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim().replace(/\s/g, "").replace(",", ".");
  if (normalized === "") return null;
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const amount = Number(normalized);
  if (!Number.isFinite(amount)) return null;
  return Math.round(amount * 100);
}

/** Convierte centavos a texto para un input numérico: 1299 → "12.99". */
export function centsToInputValue(cents: number, format: MoneyFormat = DEFAULT_MONEY_FORMAT) {
  return (cents / 100).toFixed(currencyDecimals(format));
}
