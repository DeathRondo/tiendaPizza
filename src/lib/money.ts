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
 * Convierte lo que se escribió en un input a centavos. Acepta:
 * - coma o punto decimal: "12.50", "12,5";
 * - separadores de miles, como se escriben en Chile y otros países: "12.990",
 *   "1,500", "1.234.567". Un punto o coma seguido de exactamente 3 dígitos es
 *   un separador de miles, no de decimales;
 * - ambos a la vez: "1.234,56" o "1,234.56".
 * Devuelve `null` si el valor no es un número válido o es negativo.
 */
export function parseMoneyInput(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
  }

  let text = value.trim().replace(/\s/g, "");
  if (text === "") return null;

  const withDecimals = text.match(/^(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*)([.,])(\d{1,2})$/);
  if (withDecimals && withDecimals[2] !== withDecimals[3]) {
    // "1.234,56" o "1,234.56": el último separador es el decimal.
    text = `${withDecimals[1].replace(/[.,]/g, "")}.${withDecimals[4]}`;
  } else if (/^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*$/.test(text)) {
    // "12.990", "1,500", "1.234.567": solo miles.
    text = text.replace(/[.,]/g, "");
  } else {
    text = text.replace(",", ".");
  }

  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const amount = Number(text);
  if (!Number.isFinite(amount)) return null;
  return Math.round(amount * 100);
}

/** Convierte centavos a texto para un input numérico: 1299 → "12.99". */
export function centsToInputValue(cents: number, format: MoneyFormat = DEFAULT_MONEY_FORMAT) {
  return (cents / 100).toFixed(currencyDecimals(format));
}
