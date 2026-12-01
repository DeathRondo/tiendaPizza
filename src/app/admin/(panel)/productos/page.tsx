import { Pencil, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { deleteProduct, setProductFlag } from "@/app/admin/(panel)/productos/actions";
import { ActionSwitch } from "@/components/admin/action-switch";
import { DeleteButton } from "@/components/admin/delete-button";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyRow, TBody, THead, Table, Td } from "@/components/admin/table";
import { ProductArt } from "@/components/product-art";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { inputStyles } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminProducts, getProductFormOptions } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Productos" };

export default function ProductsPage({ searchParams }: PageProps<"/admin/productos">) {
  return (
    <>
      <PageHeader
        title="Productos"
        description="Pizzas, entradas, bebidas y postres del menú."
        actions={
          <Link href="/admin/productos/nuevo" className={buttonStyles()}>
            <Plus className="size-4" aria-hidden /> Nuevo producto
          </Link>
        }
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <ProductsTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProductsTable({ searchParams }: Pick<PageProps<"/admin/productos">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const categoryId = Number(params.categoria) || undefined;
  const query = typeof params.q === "string" ? params.q.slice(0, 60) : "";

  const [products, options, settings] = await Promise.all([
    getAdminProducts({ categoryId, query }),
    getProductFormOptions(),
    getStoreSettingsFresh(),
  ]);
  const money = { currency: settings.currency, locale: settings.locale };

  return (
    <div className="space-y-4">
      <form action="/admin/productos" className="flex flex-wrap gap-2">
        <select name="categoria" defaultValue={categoryId ?? ""} aria-label="Filtrar por categoría" className={cn(inputStyles, "w-auto")}>
          <option value="">Todas las categorías</option>
          {options.categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
          <input name="q" defaultValue={query} placeholder="Buscar por nombre" aria-label="Buscar productos" className={cn(inputStyles, "w-64 pl-9")} />
        </div>
        <button type="submit" className={buttonStyles({ variant: "outline" })}>Filtrar</button>
      </form>

      <Table minWidth={900}>
        <THead columns={["Producto", "Categoría", "Precio", "Disponible", "Destacado", { label: "Acciones", srOnly: true }]} />
        <TBody>
          {products.length === 0 && (
            <EmptyRow colSpan={6}>{query || categoryId ? "No hay productos con ese filtro." : "Aún no hay productos."}</EmptyRow>
          )}
          {products.map((product) => {
            const prices = product.sizes.map((size) => size.price);
            const from = prices.length > 0 ? Math.min(...prices) : product.basePrice;
            return (
              <tr key={product.id} className={product.isAvailable ? "" : "bg-stone-50/60"}>
                <Td>
                  <div className="flex items-center gap-3">
                    <ProductArt
                      art={{
                        name: product.name,
                        categorySlug: "",
                        imageUrl: product.imageUrl,
                        isCustomizable: product.isCustomizable,
                        toppings: product.ingredients.map((item) => item.ingredient.name),
                      }}
                      className="size-11 shrink-0"
                    />
                    <div className="min-w-0">
                      <Link href={`/admin/productos/${product.id}`} className="block font-semibold hover:text-brand-700">
                        {product.name}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {product.isCustomizable && <Badge variant="outline">Personalizable</Badge>}
                        {product.isVegetarian && <Badge variant="basil">🌱</Badge>}
                        {product.isSpicy && <Badge variant="brand">🌶️</Badge>}
                      </div>
                    </div>
                  </div>
                </Td>
                <Td className="text-stone-600">
                  {product.category.name}
                  {!product.category.isActive && <span className="block text-xs text-stone-400">(categoría oculta)</span>}
                </Td>
                <Td className="tabular-nums">
                  {prices.length > 0 && <span className="text-xs text-stone-500">Desde </span>}
                  <span className="font-semibold">{formatMoney(from, money)}</span>
                  {prices.length > 0 && (
                    <span className="block text-xs text-stone-500">
                      {product.sizes.map((size) => size.size.name).join(" · ")}
                    </span>
                  )}
                </Td>
                <Td>
                  <ActionSwitch
                    checked={product.isAvailable}
                    action={setProductFlag.bind(null, product.id, "isAvailable")}
                    label={`${product.name} disponible`}
                    messages={{ on: `${product.name} disponible`, off: `${product.name} marcado como agotado` }}
                  />
                </Td>
                <Td>
                  <ActionSwitch
                    checked={product.isFeatured}
                    action={setProductFlag.bind(null, product.id, "isFeatured")}
                    label={`Destacar ${product.name}`}
                  />
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <Link
                      href={`/admin/productos/${product.id}`}
                      className={buttonStyles({ variant: "ghost", size: "sm" })}
                      aria-label={`Editar ${product.name}`}
                    >
                      <Pencil className="size-4" />
                    </Link>
                    <DeleteButton
                      itemName={product.name}
                      action={deleteProduct.bind(null, product.id)}
                      description="Los pedidos anteriores conservan su nombre y precio. Si solo quieres ocultarlo, márcalo como no disponible."
                      successMessage="Producto eliminado"
                    />
                  </div>
                </Td>
              </tr>
            );
          })}
        </TBody>
      </Table>
    </div>
  );
}
