import type { Metadata } from "next";
import { Suspense } from "react";

import { deleteSize, setSizeActive } from "@/app/admin/(panel)/tamanos/actions";
import { ActionSwitch } from "@/components/admin/action-switch";
import { SizeDialog } from "@/components/admin/catalog-dialogs";
import { DeleteButton } from "@/components/admin/delete-button";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyRow, TBody, THead, Table, Td } from "@/components/admin/table";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminSizes } from "@/lib/data/catalog-admin";

export const metadata: Metadata = { title: "Tamaños" };

export default function SizesPage() {
  return (
    <>
      <PageHeader
        title="Tamaños"
        description="Tamaños disponibles para las pizzas. El precio de cada uno se define en cada producto."
        actions={<SizeDialog />}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <SizesTable />
      </Suspense>
    </>
  );
}

async function SizesTable() {
  await requireAdmin();
  const sizes = await getAdminSizes();

  return (
    <Table>
      <THead columns={[{ label: "Orden", className: "w-20" }, "Tamaño", "Factor de extras", "Productos", "Activo", { label: "Acciones", srOnly: true }]} />
      <TBody>
        {sizes.length === 0 && <EmptyRow colSpan={6}>Aún no hay tamaños.</EmptyRow>}
        {sizes.map((size) => (
          <tr key={size.id} className={size.isActive ? "" : "text-stone-400"}>
            <Td className="tabular-nums">{size.sortOrder}</Td>
            <Td>
              <span className="block font-semibold">{size.name}</span>
              {size.description && <span className="text-xs text-stone-500">{size.description}</span>}
            </Td>
            <Td className="tabular-nums">×{size.extraMultiplier}</Td>
            <Td className="tabular-nums">{size._count.productSizes}</Td>
            <Td>
              <ActionSwitch checked={size.isActive} action={setSizeActive.bind(null, size.id)} label={`Activar ${size.name}`} />
            </Td>
            <Td>
              <div className="flex justify-end gap-1">
                <SizeDialog size={size} />
                <DeleteButton
                  itemName={size.name}
                  action={deleteSize.bind(null, size.id)}
                  description={
                    size._count.productSizes > 0
                      ? `Se eliminará también su precio en ${size._count.productSizes} producto(s). Si solo quieres dejar de ofrecerlo, desactívalo.`
                      : undefined
                  }
                  successMessage="Tamaño eliminado"
                />
              </div>
            </Td>
          </tr>
        ))}
      </TBody>
    </Table>
  );
}
