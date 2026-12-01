import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { deleteProduct } from "@/app/admin/(panel)/productos/actions";
import { ProductForm } from "@/app/admin/(panel)/productos/product-form";
import { DeleteButton } from "@/components/admin/delete-button";
import { requireAdmin } from "@/lib/auth/dal";
import { getProductFormOptions, getProductForEdit } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";

export const metadata: Metadata = { title: "Editar producto" };

export default function EditProductPage({ params }: PageProps<"/admin/productos/[id]">) {
  return (
    <>
      <Link href="/admin/productos" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900">
        <ArrowLeft className="size-4" aria-hidden /> Volver a productos
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <EditProduct params={params} />
      </Suspense>
    </>
  );
}

async function EditProduct({ params }: Pick<PageProps<"/admin/productos/[id]">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isSafeInteger(productId) || productId <= 0) notFound();

  const [product, options, settings] = await Promise.all([
    getProductForEdit(productId),
    getProductFormOptions(),
    getStoreSettingsFresh(),
  ]);
  if (!product) notFound();

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">{product.name}</h1>
          <Link
            href={`/producto/${product.slug}`}
            target="_blank"
            className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
          >
            Ver en la tienda <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        </div>
        <DeleteButton
          itemName={product.name}
          action={deleteProduct.bind(null, product.id)}
          description="Los pedidos anteriores conservan su nombre y precio. Si solo quieres ocultarlo, márcalo como no disponible."
          successMessage="Producto eliminado"
          withLabel
          redirectTo="/admin/productos"
        />
      </div>
      <ProductForm
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          categoryId: product.categoryId,
          imageUrl: product.imageUrl,
          basePrice: product.basePrice,
          isCustomizable: product.isCustomizable,
          isAvailable: product.isAvailable,
          isFeatured: product.isFeatured,
          isVegetarian: product.isVegetarian,
          isSpicy: product.isSpicy,
          sortOrder: product.sortOrder,
          sizes: product.sizes.map((size) => ({ sizeId: size.sizeId, price: size.price })),
          ingredients: product.ingredients.map((item) => ({ ingredientId: item.ingredientId, isRemovable: item.isRemovable })),
        }}
        options={options}
        money={{ currency: settings.currency, locale: settings.locale }}
      />
    </>
  );
}
