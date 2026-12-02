import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductCustomizer } from "@/components/store/product-customizer";
import { getCustomizationOptions, getProductBySlug } from "@/lib/data/store";

export async function generateMetadata({
  params,
}: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Producto no encontrado" };
  return { title: product.name, description: product.description };
}

/**
 * Detalle de producto. El `slug` se lee dentro de <Suspense>, así el resto de
 * la página (encabezado, enlace de volver) se sirve al instante y el producto
 * se completa en cuanto se resuelve.
 */
export default function ProductPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-40 lg:pb-16">
      <Link
        href="/#menu"
        className="inline-flex items-center gap-1.5 rounded-full py-1 text-sm font-semibold text-stone-600 transition-colors hover:text-stone-900"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Volver al menú
      </Link>
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/producto/[slug]">, "params">) {
  const { slug } = await params;
  const [product, options] = await Promise.all([
    getProductBySlug(slug),
    getCustomizationOptions(),
  ]);
  if (!product) notFound();

  return <ProductCustomizer product={product} options={options} />;
}

function ProductSkeleton() {
  return (
    <div className="mt-6 grid animate-pulse gap-8 lg:grid-cols-2 lg:gap-14" aria-hidden>
      <div className="mx-auto aspect-square w-full max-w-md rounded-[2.5rem] bg-stone-200/70" />
      <div className="space-y-4">
        <div className="h-4 w-24 rounded bg-stone-200" />
        <div className="h-12 w-2/3 rounded-lg bg-stone-200" />
        <div className="h-5 w-full rounded bg-stone-200" />
        <div className="h-5 w-4/5 rounded bg-stone-200" />
        <div className="grid grid-cols-3 gap-3 pt-6">
          <div className="h-24 rounded-2xl bg-stone-200" />
          <div className="h-24 rounded-2xl bg-stone-200" />
          <div className="h-24 rounded-2xl bg-stone-200" />
        </div>
      </div>
    </div>
  );
}
