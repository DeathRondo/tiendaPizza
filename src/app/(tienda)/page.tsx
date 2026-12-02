import { Bike, Clock, Store } from "lucide-react";

import { PizzaArt } from "@/components/product-art";
import { CategoryNav } from "@/components/store/category-nav";
import { ProductCard } from "@/components/store/product-card";
import { Badge } from "@/components/ui/badge";
import { getMenu, getStoreSettings } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";

/**
 * Página principal: presentación de la tienda y menú completo.
 * Los datos vienen de funciones con `"use cache"`, por eso la página se
 * prerenderiza y carga al instante.
 */
export default async function MenuPage() {
  const [settings, menu] = await Promise.all([getStoreSettings(), getMenu()]);
  const money = { currency: settings.currency, locale: settings.locale };
  const products = menu.flatMap((category) => category.products);
  const featured = products.filter((product) => product.isFeatured && product.isAvailable);
  const heroPizza = featured[0] ?? products.find((product) => product.isCustomizable);

  const deliveryInfo = settings.deliveryEnabled
    ? settings.deliveryFee === 0
      ? "Envío gratis"
      : settings.freeDeliveryThreshold !== null
        ? `Envío ${formatMoney(settings.deliveryFee, money)} · gratis desde ${formatMoney(settings.freeDeliveryThreshold, money)}`
        : `Envío ${formatMoney(settings.deliveryFee, money)}`
    : null;

  return (
    <>
      {/* Presentación */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 pb-12 md:grid-cols-[1.1fr_1fr] md:pt-16">
        <div>
          {settings.isOpen ? (
            <Badge variant="basil" className="px-3 py-1 text-sm">
              <span className="size-2 animate-pulse rounded-full bg-basil-500" aria-hidden />
              Abierto · recibiendo pedidos
            </Badge>
          ) : (
            <Badge variant="neutral" className="px-3 py-1 text-sm">
              <span className="size-2 rounded-full bg-stone-400" aria-hidden />
              Cerrado por ahora
            </Badge>
          )}
          <h1 className="mt-5 font-display text-5xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl">
            {settings.tagline ?? `Bienvenido a ${settings.storeName}`}
          </h1>
          <p className="mt-5 max-w-lg text-lg text-stone-600">
            Elige tu pizza, ajusta el tamaño, la masa y los ingredientes a tu gusto, y recíbela
            recién salida del horno.
          </p>
          <ul className="mt-7 flex flex-wrap gap-2 text-sm text-stone-700">
            {settings.deliveryEnabled && (
              <li className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 ring-1 ring-stone-200">
                <Bike className="size-4 text-brand-600" aria-hidden />
                Entrega en ~{settings.estimatedDeliveryMinutes} min
              </li>
            )}
            {deliveryInfo && (
              <li className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 ring-1 ring-stone-200">
                <Store className="size-4 text-brand-600" aria-hidden />
                {deliveryInfo}
              </li>
            )}
            {settings.openingHours && (
              <li className="flex items-center gap-2 rounded-full bg-white px-3.5 py-2 ring-1 ring-stone-200">
                <Clock className="size-4 text-brand-600" aria-hidden />
                {settings.openingHours}
              </li>
            )}
          </ul>
          <a
            href="#menu"
            className="mt-8 inline-flex h-13 items-center rounded-xl bg-brand-600 px-7 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            Ver el menú
          </a>
        </div>
        {heroPizza && (
          <div className="relative mx-auto w-full max-w-64 sm:max-w-sm md:max-w-md">
            <div className="absolute inset-6 rounded-full bg-brand-500/20 blur-3xl" aria-hidden />
            <PizzaArt
              seed={heroPizza.name}
              toppings={heroPizza.toppings}
              label={heroPizza.name}
              className="relative w-full motion-safe:animate-[spin_90s_linear_infinite]"
            />
          </div>
        )}
      </section>

      <div id="menu" className="mx-auto max-w-6xl scroll-mt-16 px-4">
        {menu.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center text-stone-600">
            Todavía no hay productos en el menú.
          </p>
        ) : (
          <>
            <CategoryNav categories={menu.map(({ slug, name }) => ({ slug, name }))} />

            {featured.length > 0 && (
              <section aria-labelledby="favoritas" className="pt-10">
                <h2 id="favoritas" className="font-display text-3xl font-bold tracking-tight">
                  ⭐ Las favoritas
                </h2>
                <p className="mt-1 text-stone-600">Las más pedidas por nuestros clientes.</p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {featured.map((product) => (
                    <ProductCard key={product.id} product={product} money={money} />
                  ))}
                </div>
              </section>
            )}

            {menu.map((category) => (
              <section
                key={category.id}
                id={category.slug}
                aria-labelledby={`titulo-${category.slug}`}
                className="scroll-mt-32 pt-14"
              >
                <h2
                  id={`titulo-${category.slug}`}
                  className="font-display text-3xl font-bold tracking-tight"
                >
                  {category.name}
                </h2>
                {category.description && (
                  <p className="mt-1 text-stone-600">{category.description}</p>
                )}
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {category.products.map((product) => (
                    <ProductCard key={product.id} product={product} money={money} />
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </div>
    </>
  );
}
