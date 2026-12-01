import { Bike, ChevronRight, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { Card, PageHeader } from "@/components/admin/page-header";
import { SalesChart } from "@/components/admin/sales-chart";
import { StatTile } from "@/components/admin/stat-tile";
import { AutoRefresh } from "@/components/auto-refresh";
import { LocalTime } from "@/components/local-time";
import { buildSalesChartData } from "@/lib/admin/sales-axis";
import { getDashboardData } from "@/lib/data/admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";
import { formatOrderNumber } from "@/lib/orders/checkout";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Resumen de la actividad de la tienda." />
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  const settings = await getStoreSettingsFresh();
  const data = await getDashboardData(settings.timeZone);
  const money = { currency: settings.currency, locale: settings.locale };
  const maxQuantity = Math.max(...data.topProducts.map((product) => product.quantity), 1);

  return (
    <div className="space-y-6">
      <AutoRefresh intervalMs={30_000} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Ventas de hoy"
          value={formatMoney(data.today.sales, money)}
          current={data.today.sales}
          previous={data.yesterday.sales}
        />
        <StatTile
          label="Pedidos de hoy"
          value={String(data.today.orders)}
          current={data.today.orders}
          previous={data.yesterday.orders}
        />
        <StatTile
          label="Ticket promedio de hoy"
          value={formatMoney(data.today.averageTicket, money)}
          footer={<span className="text-stone-500">Sin contar pedidos cancelados</span>}
        />
        <StatTile
          label="Pedidos en curso"
          value={String(data.activeOrders)}
          footer={
            <Link href="/admin/pedidos" className="font-semibold text-brand-700 hover:underline">
              Ver la cola de pedidos →
            </Link>
          }
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Ventas de los últimos 7 días" description="Pedidos no cancelados, por día.">
          <SalesChart data={buildSalesChartData(data.salesByDay, money)} />
        </Card>

        <Card title="Más vendidos" description="Unidades en los últimos 7 días.">
          {data.topProducts.length === 0 ? (
            <p className="text-sm text-stone-500">Todavía no hay ventas esta semana.</p>
          ) : (
            <ol className="space-y-4">
              {data.topProducts.map((product, index) => (
                <li key={product.name} className="text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-medium">
                      <span className="mr-2 text-stone-400 tabular-nums">{index + 1}.</span>
                      {product.name}
                    </span>
                    <span className="shrink-0 text-stone-600 tabular-nums">
                      {product.quantity} u · {formatMoney(product.revenue, money)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-brand-100">
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${(product.quantity / maxQuantity) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <Card
        title="Pedidos recientes"
        actions={
          <Link href="/admin/pedidos?estado=todos" className="text-sm font-semibold text-brand-700 hover:underline">
            Ver todos
          </Link>
        }
      >
        {data.recentOrders.length === 0 ? (
          <p className="text-sm text-stone-500">Aún no hay pedidos.</p>
        ) : (
          <ul className="-my-3 divide-y divide-stone-100">
            {data.recentOrders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/pedidos/${order.id}`}
                  className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-stone-50"
                >
                  {order.type === "DELIVERY" ? (
                    <Bike className="size-5 shrink-0 text-stone-400" aria-label="Envío" />
                  ) : (
                    <Store className="size-5 shrink-0 text-stone-400" aria-label="Retiro" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {formatOrderNumber(order.id)} · {order.customerName}
                    </span>
                    <span className="text-xs text-stone-500">
                      <LocalTime
                        date={order.createdAt.toISOString()}
                        options={{ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }}
                      />
                    </span>
                  </span>
                  <OrderStatusBadge status={order.status} />
                  <span className="w-24 text-right text-sm font-semibold tabular-nums">
                    {formatMoney(order.total, money)}
                  </span>
                  <ChevronRight className="size-4 text-stone-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-hidden>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-stone-200/70" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="h-80 rounded-2xl bg-stone-200/70" />
        <div className="h-80 rounded-2xl bg-stone-200/70" />
      </div>
    </div>
  );
}
