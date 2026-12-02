"use client";

import { ChevronRight, Loader2, Search } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useSyncExternalStore } from "react";

import { lookupOrder, type LookupState } from "@/app/(tienda)/seguimiento/actions";
import { LocalTime } from "@/components/local-time";
import { useFormatMoney } from "@/components/store/store-settings-provider";
import { buttonStyles } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { loadRecentOrders, type RecentOrder } from "@/lib/browser-storage";
import { formatOrderNumber } from "@/lib/orders/checkout";

export function OrderLookupForm() {
  const [state, formAction, pending] = useActionState<LookupState, FormData>(lookupOrder, {});

  return (
    <form
      // onSubmit en vez de action: React no vacía los campos si el pedido no se encuentra.
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Número de pedido"
          name="orderNumber"
          inputMode="numeric"
          placeholder="Ej: 0042"
          required
        />
        <TextField
          label="Teléfono"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="El que usaste al pedir"
          required
        />
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonStyles({ size: "lg", className: "w-full sm:w-auto" })}>
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Search className="size-5" aria-hidden />}
        Buscar pedido
      </button>
    </form>
  );
}

// Lectura de localStorage compatible con el render del servidor.
let cachedRaw: string | null = null;
let cachedOrders: RecentOrder[] = [];
function getRecentOrdersSnapshot() {
  const raw = window.localStorage.getItem("tienda-pizza:pedidos");
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedOrders = loadRecentOrders();
  }
  return cachedOrders;
}
const emptyOrders: RecentOrder[] = [];
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** Últimos pedidos hechos desde este navegador. */
export function RecentOrders() {
  const orders = useSyncExternalStore(subscribe, getRecentOrdersSnapshot, () => emptyOrders);
  const formatMoney = useFormatMoney();
  if (orders.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="font-display text-xl font-bold">Tus pedidos recientes</h2>
      <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-3xl border border-stone-200 bg-white">
        {orders.map((order) => (
          <li key={order.token}>
            <Link
              href={`/pedido/${order.token}`}
              className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-stone-50"
            >
              <span>
                <span className="block font-semibold">Pedido {formatOrderNumber(order.orderId)}</span>
                <span className="text-sm text-stone-500">
                  <LocalTime
                    date={order.createdAt}
                    options={{ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }}
                  />
                  {" · "}
                  {formatMoney(order.total)}
                </span>
              </span>
              <ChevronRight className="size-5 text-stone-400" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
