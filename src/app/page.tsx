import { Suspense } from "react";

import { prisma } from "@/lib/db";

/**
 * Página temporal: confirma que el proyecto y la base de datos funcionan.
 * Se reemplaza por el menú de la tienda en la siguiente etapa.
 */
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16">
      <p className="text-6xl" aria-hidden>
        🍕
      </p>
      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-stone-900">
        Tienda de Pizzas
      </h1>
      <p className="mt-2 text-lg text-stone-600">La configuración inicial del proyecto está lista.</p>

      <Suspense
        fallback={<p className="mt-8 text-sm text-stone-500">Consultando la base de datos…</p>}
      >
        <DatabaseStatus />
      </Suspense>
    </main>
  );
}

/** Consulta la base de datos en cada visita (por eso va dentro de <Suspense>). */
async function DatabaseStatus() {
  const [categories, products, orders] = await Promise.all([
    prisma.category.count(),
    prisma.product.count(),
    prisma.order.count(),
  ]);

  const stats = [
    { label: "Categorías", value: categories },
    { label: "Productos", value: products },
    { label: "Pedidos", value: orders },
  ];

  return (
    <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <p className="flex items-center gap-2 text-sm font-medium text-basil-700">
        <span className="size-2 rounded-full bg-basil-500" aria-hidden />
        Base de datos conectada
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-4">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt className="text-sm text-stone-500">{stat.label}</dt>
            <dd className="font-display text-3xl font-semibold tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
      {products === 0 && (
        <p className="mt-4 text-sm text-stone-600">
          Aún no hay productos. Ejecuta <code className="font-mono">npm run db:seed</code> para
          cargar el menú de ejemplo.
        </p>
      )}
    </section>
  );
}
