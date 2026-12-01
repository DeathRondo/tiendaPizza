import { formatMoney, type MoneyFormat } from "@/lib/money";

export type SalesDay = { key: string; label: string; total: number; orders: number };

export type SalesChartData = {
  /** Valor máximo del eje (en unidades de la moneda, no centavos). */
  top: number;
  ticks: { value: number; label: string }[];
  days: (SalesDay & { totalLabel: string })[];
};

/** Paso "redondo" para el eje: 1, 2, 2.5 o 5 × 10ⁿ. */
export function niceStep(max: number, steps: number) {
  const rough = max / steps;
  const power = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / power;
  const nice =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  return nice * power;
}

/**
 * Prepara los datos del gráfico de ventas, con todos los textos ya formateados.
 * Se ejecuta en el servidor: así el navegador no formatea números y no hay
 * diferencias de hidratación entre versiones de Intl (ej. "$0" vs "$0.0").
 */
export function buildSalesChartData(days: SalesDay[], money: MoneyFormat): SalesChartData {
  const maxUnits = Math.max(...days.map((day) => day.total), 0) / 100;
  const step = maxUnits > 0 ? niceStep(maxUnits, 4) : 1;
  const top = Math.max(step, Math.ceil(maxUnits / step) * step);
  // Eje: formato compacto (1K, 2.5K) y sin decimales si el paso es entero.
  const axis = new Intl.NumberFormat(money.locale, {
    style: "currency",
    currency: money.currency,
    notation: "compact",
    minimumFractionDigits: 0,
    maximumFractionDigits: Number.isInteger(step) ? 0 : 1,
  });

  return {
    top,
    ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, index) => {
      const value = index * step;
      return { value, label: axis.format(value) };
    }),
    days: days.map((day) => ({
      ...day,
      totalLabel: formatMoney(day.total, money),
    })),
  };
}
