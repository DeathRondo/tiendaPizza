import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ProductForm } from "@/app/admin/(panel)/productos/product-form";
import { PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/auth/dal";
import { getProductFormOptions } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function NewProductPage() {
  return (
    <>
      <Link href="/admin/productos" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900">
        <ArrowLeft className="size-4" aria-hidden /> Volver a productos
      </Link>
      <PageHeader title="Nuevo producto" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <NewProductForm />
      </Suspense>
    </>
  );
}

async function NewProductForm() {
  await requireAdmin();
  const [options, settings] = await Promise.all([getProductFormOptions(), getStoreSettingsFresh()]);

  if (options.categories.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
        Primero crea una{" "}
        <Link href="/admin/categorias" className="font-semibold text-brand-700 underline">categoría</Link> para el producto.
      </p>
    );
  }

  return <ProductForm options={options} money={{ currency: settings.currency, locale: settings.locale }} />;
}
