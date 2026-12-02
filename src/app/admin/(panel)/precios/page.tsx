import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PriceEditor } from "@/app/admin/(panel)/precios/price-editor";
import { PageHeader } from "@/components/admin/page-header";
import { buttonStyles } from "@/components/ui/button";
import { groupProductsForPriceEditor } from "@/lib/admin/price-editor";
import { requireAdmin } from "@/lib/auth/dal";
import { getPriceEditorProducts } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";

export const metadata: Metadata = { title: "Precios" };

export default function PricesPage() {
  return (
    <>
      <PageHeader
        title="Precios"
        description="Edita los precios de todo el menú en una sola pantalla. Los cambios se guardan juntos."
        actions={
          <Link href="/admin/productos/nuevo" className={buttonStyles({ variant: "outline" })}>
            <Plus className="size-4" aria-hidden /> Agregar producto
          </Link>
        }
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <PricesLoader />
      </Suspense>
    </>
  );
}

/** Huella corta de los precios: cambia cuando alguien los modifica. */
function pricesVersion(products: Awaited<ReturnType<typeof getPriceEditorProducts>>) {
  const text = products
    .map((product) => `${product.id}:${product.basePrice}:${product.sizes.map((size) => `${size.id}=${size.price}`).join(",")}`)
    .join(";");
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

async function PricesLoader() {
  await requireAdmin();
  const [products, settings] = await Promise.all([getPriceEditorProducts(), getStoreSettingsFresh()]);

  if (products.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
        Aún no hay productos.{" "}
        <Link href="/admin/productos/nuevo" className="font-semibold text-brand-700 underline">
          Agrega el primero
        </Link>
        .
      </p>
    );
  }

  return (
    <PriceEditor
      categories={groupProductsForPriceEditor(products)}
      // Incluye la moneda: si se cambia en Configuración, el editor vuelve a partir de cero.
      version={`${pricesVersion(products)}-${settings.currency}`}
      money={{ currency: settings.currency, locale: settings.locale }}
    />
  );
}
