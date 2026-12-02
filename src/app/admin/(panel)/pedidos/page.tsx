import { Bike, ChevronLeft, ChevronRight, Paperclip, Search, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdvanceOrderButton } from "@/components/admin/order-actions";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/admin/order-status-badge";
import { PageHeader } from "@/components/admin/page-header";
import { AutoRefresh } from "@/components/auto-refresh";
import { LocalTime } from "@/components/local-time";
import { inputStyles } from "@/components/ui/field";
import { ACTIVE_STATUSES, getOrders, type OrderListFilter } from "@/lib/data/admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, type OrderStatusValue } from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/orders/checkout";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pedidos" };

const STATUS_FILTERS: OrderStatusValue[] = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

function parseFilter(value: string | string[] | undefined): OrderListFilter {
  if (value === "todos") return "todos";
  if (typeof value === "string" && (STATUS_FILTERS as string[]).includes(value)) {
    return value as OrderStatusValue;
  }
  return "activos";
}

export default function OrdersPage({ searchParams }: PageProps<"/admin/pedidos">) {
  return (
    <>
      <PageHeader title="Pedidos" description="La lista se actualiza sola cada 20 segundos." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <OrdersList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrdersList({ searchParams }: Pick<PageProps<"/admin/pedidos">, "searchParams">) {
  const params = await searchParams;
  const filter = parseFilter(params.estado);
  const query = typeof params.q === "string" ? params.q.slice(0, 60) : "";
  const page = Math.max(1, Number(params.pagina) || 1);

  const [settings, data] = await Promise.all([
    getStoreSettingsFresh(),
    getOrders({ filter, query, page }),
  ]);
  const money = { currency: settings.currency, locale: settings.locale };
  const activeCount = ACTIVE_STATUSES.reduce((sum, status) => sum + (data.counts[status] ?? 0), 0);
  const allCount = Object.values(data.counts).reduce((sum, count) => sum + (count ?? 0), 0);

  const hrefWith = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    const merged = { estado: filter === "activos" ? undefined : filter, q: query || undefined, ...changes };
    for (const [key, value] of Object.entries(merged)) {
      if (value !== undefined && value !== "") next.set(key, String(value));
    }
    const qs = next.toString();
    return `/admin/pedidos${qs ? `?${qs}` : ""}`;
  };

  const tabs: { value: OrderListFilter; label: string; count: number }[] = [
    { value: "activos", label: "En curso", count: activeCount },
    ...STATUS_FILTERS.map((status) => ({
      value: status,
      label: ORDER_STATUS_LABELS[status],
      count: data.counts[status] ?? 0,
    })),
    { value: "todos", label: "Todos", count: allCount },
  ];

  return (
    <div className="space-y-4">
      <AutoRefresh intervalMs={20_000} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filtrar por estado" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {tabs.map((tab) => (
            <Link
              key={tab.value}
              href={hrefWith({ estado: tab.value === "activos" ? undefined : tab.value, pagina: undefined })}
              aria-current={filter === tab.value ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                filter === tab.value
                  ? "bg-stone-900 text-white"
                  : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-xs tabular-nums",
                  filter === tab.value ? "bg-white/20" : "bg-stone-100",
                )}
              >
                {tab.count}
              </span>
            </Link>
          ))}
        </nav>
        <form action="/admin/pedidos" className="relative w-full sm:w-72">
          {filter !== "activos" && <input type="hidden" name="estado" value={filter} />}
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
          <input
            name="q"
            defaultValue={query}
            placeholder="N.º, cliente o teléfono"
            aria-label="Buscar pedidos"
            className={cn(inputStyles, "pl-9")}
          />
        </form>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-xs">
        {data.orders.length === 0 ? (
          <p className="p-10 text-center text-stone-500">
            {query ? "No hay pedidos que coincidan con la búsqueda." : "No hay pedidos en esta vista."}
          </p>
        ) : (
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold tracking-wide text-stone-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">Pedido</th>
                <th scope="col" className="px-4 py-3">Cliente</th>
                <th scope="col" className="px-4 py-3">Entrega</th>
                <th scope="col" className="px-4 py-3 text-right">Total</th>
                <th scope="col" className="px-4 py-3">Pago</th>
                <th scope="col" className="px-4 py-3">Estado</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.orders.map((order) => (
                <tr key={order.id} className={cn("hover:bg-stone-50", order.status === "PENDING" && "bg-cheese-100/40")}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/pedidos/${order.id}`} className="font-semibold text-stone-900 hover:text-brand-700">
                      {formatOrderNumber(order.id)}
                    </Link>
                    <span className="block text-xs text-stone-500">
                      <LocalTime
                        date={order.createdAt.toISOString()}
                        options={{ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }}
                      />
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-medium">{order.customerName}</span>
                    <span className="text-xs text-stone-500">{order.customerPhone}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5 text-stone-700">
                      {order.type === "DELIVERY" ? (
                        <><Bike className="size-4 text-stone-400" aria-hidden /> Envío</>
                      ) : (
                        <><Store className="size-4 text-stone-400" aria-hidden /> Retiro</>
                      )}
                    </span>
                    <span className="text-xs text-stone-500">
                      {order._count.items} {order._count.items === 1 ? "producto" : "productos"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatMoney(order.total, money)}</td>
                  <td className="px-4 py-3">
                    <span className="block text-stone-700">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                    <PaymentStatusBadge status={order.paymentStatus} />
                    {order.transferProof && order.paymentStatus === "PENDING" && (
                      <span className="mt-1 flex w-fit items-center gap-1 rounded-full bg-cheese-100 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-cheese-700">
                        <Paperclip className="size-3" aria-hidden /> Comprobante por revisar
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <AdvanceOrderButton orderId={order.id} type={order.type} status={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data.pageCount > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-between text-sm">
          <span className="text-stone-500">
            Página {page} de {data.pageCount} · {data.total} pedidos
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={hrefWith({ pagina: page - 1 })} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-medium hover:bg-stone-50">
                <ChevronLeft className="size-4" aria-hidden /> Anterior
              </Link>
            )}
            {page < data.pageCount && (
              <Link href={hrefWith({ pagina: page + 1 })} className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-medium hover:bg-stone-50">
                Siguiente <ChevronRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
