import type { Metadata } from "next";

import { OrderLookupForm, RecentOrders } from "@/components/store/order-lookup";

export const metadata: Metadata = {
  title: "Seguir mi pedido",
};

export default function TrackOrderPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-10 pb-16">
      <p className="text-5xl" aria-hidden>
        🛵
      </p>
      <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight">Seguir mi pedido</h1>
      <p className="mt-2 text-stone-600">
        Ingresa el número de pedido que te mostramos al confirmarlo y el teléfono con el que lo
        hiciste.
      </p>
      <div className="mt-8 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <OrderLookupForm />
      </div>
      <RecentOrders />
    </div>
  );
}
