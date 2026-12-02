import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { deleteCategory, setCategoryActive } from "@/app/admin/(panel)/categorias/actions";
import { ActionSwitch } from "@/components/admin/action-switch";
import { CategoryDialog } from "@/components/admin/catalog-dialogs";
import { DeleteButton } from "@/components/admin/delete-button";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyRow, TBody, THead, Table, Td } from "@/components/admin/table";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminCategories } from "@/lib/data/catalog-admin";

export const metadata: Metadata = { title: "Categorías" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader
        title="Categorías"
        description="Secciones del menú, en el orden en que aparecen en la tienda."
        actions={<CategoryDialog />}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <CategoriesTable />
      </Suspense>
    </>
  );
}

async function CategoriesTable() {
  await requireAdmin();
  const categories = await getAdminCategories();

  return (
    <Table>
      <THead columns={[{ label: "Orden", className: "w-20" }, "Categoría", "Productos", "Visible", { label: "Acciones", srOnly: true }]} />
      <TBody>
        {categories.length === 0 && <EmptyRow colSpan={5}>Aún no hay categorías.</EmptyRow>}
        {categories.map((category) => (
          <tr key={category.id} className={category.isActive ? "" : "text-stone-400"}>
            <Td className="tabular-nums">{category.sortOrder}</Td>
            <Td>
              <span className="block font-semibold">{category.name}</span>
              <span className="text-xs text-stone-500">/#{category.slug}</span>
            </Td>
            <Td className="tabular-nums">{category._count.products}</Td>
            <Td>
              <ActionSwitch
                checked={category.isActive}
                action={setCategoryActive.bind(null, category.id)}
                label={`Mostrar ${category.name} en la tienda`}
              />
            </Td>
            <Td>
              <div className="flex items-center justify-end gap-1">
                <Link
                  href={`/admin/productos/nuevo?categoria=${category.id}`}
                  className="mr-1 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap text-brand-700 hover:bg-brand-50"
                >
                  <Plus className="size-4" aria-hidden /> Agregar producto
                </Link>
                <CategoryDialog category={category} />
                <DeleteButton
                  itemName={category.name}
                  action={deleteCategory.bind(null, category.id)}
                  description="Solo se pueden eliminar categorías sin productos. Si quieres ocultarla, desactívala."
                  successMessage="Categoría eliminada"
                />
              </div>
            </Td>
          </tr>
        ))}
      </TBody>
    </Table>
  );
}
