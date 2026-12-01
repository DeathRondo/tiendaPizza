"use client";

import { useState } from "react";

import type { SalesChartData } from "@/lib/admin/sales-axis";
import { cn } from "@/lib/utils";

/**
 * Columnas de ventas por día. Una sola serie (sin leyenda: el título la
 * nombra), columnas de máximo 24px con esquinas superiores redondeadas,
 * cuadrícula tenue, el valor de hoy rotulado y tooltip al pasar el mouse o
 * enfocar con teclado. Incluye una tabla oculta para lectores de pantalla.
 * Todos los textos llegan ya formateados desde el servidor.
 */
export function SalesChart({ data }: { data: SalesChartData }) {
  const [active, setActive] = useState<number | null>(null);
  const { top, ticks, days } = data;
  const lastIndex = days.length - 1;

  return (
    <div>
      <div className="relative h-60 pl-14">
        {/* Cuadrícula y eje Y */}
        {ticks.map((tick) => (
          <div
            key={tick.value}
            aria-hidden
            className="absolute right-0 left-14 border-t border-stone-200"
            style={{ bottom: `${(tick.value / top) * 100}%` }}
          >
            <span className="absolute -top-2.5 -left-14 w-12 text-right text-xs text-stone-500 tabular-nums">
              {tick.label}
            </span>
          </div>
        ))}

        {/* Columnas */}
        <div className="absolute inset-0 left-14 flex items-end">
          {days.map((day, index) => {
            const height = (day.total / 100 / top) * 100;
            const isActive = active === index;
            return (
              <button
                key={day.key}
                type="button"
                aria-label={`${day.label}: ${day.totalLabel} en ${day.orders} pedidos`}
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                className="group relative flex h-full flex-1 cursor-default items-end justify-center outline-none"
              >
                {/* Valor rotulado solo en la última columna (hoy) */}
                {index === lastIndex && day.total > 0 && !isActive && (
                  <span
                    aria-hidden
                    className="absolute text-xs font-semibold whitespace-nowrap text-stone-700 tabular-nums"
                    style={{ bottom: `calc(${height}% + 6px)` }}
                  >
                    {day.totalLabel}
                  </span>
                )}
                <span
                  className={cn(
                    "w-full max-w-6 rounded-t-[4px] transition-colors",
                    isActive ? "bg-brand-700" : "bg-brand-600",
                    "group-focus-visible:ring-2 group-focus-visible:ring-brand-400 group-focus-visible:ring-offset-2",
                  )}
                  style={{ height: `${Math.max(height, day.total > 0 ? 1 : 0)}%` }}
                />
                {isActive && (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute z-10 -translate-y-2 rounded-xl bg-stone-900 px-3 py-2 text-left text-xs whitespace-nowrap text-white shadow-lg"
                    style={{ bottom: `${height}%` }}
                  >
                    <span className="block text-sm font-semibold tabular-nums">{day.totalLabel}</span>
                    <span className="text-stone-300">
                      {day.label} · {day.orders} {day.orders === 1 ? "pedido" : "pedidos"}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Eje X */}
      <div className="mt-2 flex pl-14" aria-hidden>
        {days.map((day, index) => (
          <span
            key={day.key}
            className={cn(
              "flex-1 text-center text-xs capitalize",
              index === lastIndex ? "font-semibold text-stone-900" : "text-stone-500",
            )}
          >
            {index === lastIndex ? "Hoy" : day.label}
          </span>
        ))}
      </div>

      {/* Vista de tabla para lectores de pantalla */}
      <table className="sr-only">
        <caption>Ventas por día, últimos 7 días</caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Ventas</th>
            <th scope="col">Pedidos</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.key}>
              <th scope="row">{day.label}</th>
              <td>{day.totalLabel}</td>
              <td>{day.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
