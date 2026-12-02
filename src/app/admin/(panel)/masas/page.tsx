import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { deleteCrust, setCrustActive } from "@/app/admin/(panel)/masas/actions";
import { ActionSwitch } from "@/components/admin/action-switch";
import { CrustDialog } from "@/components/admin/catalog-dialogs";
import { DeleteButton } from "@/components/admin/delete-button";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyRow, TBody, THead, Table, Td } from "@/components/admin/table";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminCrusts } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Masas" };

export default function CrustsPage() {
  return (
    <>
      <PageHeader title="Masas" description="Tipos de masa que el cliente puede elegir en las pizzas personalizables." />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <CrustsTable />
      </Suspense>
    </>
  );
}

async function CrustsTable() {
  await requireAdmin();
  const [crusts, settings] = await Promise.all([getAdminCrusts(), getStoreSettingsFresh()]);
  const money = { currency: settings.currency, locale: settings.locale };
  // Con la elección desactivada, las pizzas se preparan con la primera masa activa.
  const defaultCrust = crusts.find((crust) => crust.isActive);

  return (
    <div className="space-y-4">
      {!settings.crustSelectionEnabled && (
        <p className="rounded-2xl bg-cheese-100 px-4 py-3 text-sm text-cheese-700">
          La elección de masa está <strong>desactivada</strong>: los clientes no ven estas opciones y
          las pizzas se preparan con la primera masa activa
          {defaultCrust && (
            <>
              {" "}
              (<strong>{defaultCrust.name}</strong>)
            </>
          )}
          . Puedes activarla en{" "}
          <Link href="/admin/configuracion" className="font-semibold underline">
            Configuración
          </Link>
          .
        </p>
      )}
      <div className="flex justify-end">
        <CrustDialog money={money} />
      </div>
      <Table>
        <THead columns={[{ label: "Orden", className: "w-20" }, "Masa", "Recargo", "Activa", { label: "Acciones", srOnly: true }]} />
        <TBody>
          {crusts.length === 0 && <EmptyRow colSpan={5}>Aún no hay masas.</EmptyRow>}
          {crusts.map((crust) => (
            <tr key={crust.id} className={crust.isActive ? "" : "text-stone-400"}>
              <Td className="tabular-nums">{crust.sortOrder}</Td>
              <Td>
                <span className="block font-semibold">{crust.name}</span>
                {crust.description && <span className="text-xs text-stone-500">{crust.description}</span>}
              </Td>
              <Td className="tabular-nums">{crust.price > 0 ? `+${formatMoney(crust.price, money)}` : "Incluida"}</Td>
              <Td>
                <ActionSwitch checked={crust.isActive} action={setCrustActive.bind(null, crust.id)} label={`Activar ${crust.name}`} />
              </Td>
              <Td>
                <div className="flex justify-end gap-1">
                  <CrustDialog crust={crust} money={money} />
                  <DeleteButton itemName={crust.name} action={deleteCrust.bind(null, crust.id)} successMessage="Masa eliminada" />
                </div>
              </Td>
            </tr>
          ))}
        </TBody>
      </Table>
    </div>
  );
}
