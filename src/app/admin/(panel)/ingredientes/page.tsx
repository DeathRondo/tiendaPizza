import type { Metadata } from "next";
import { Suspense } from "react";

import {
  deleteIngredient,
  setIngredientAvailable,
  setIngredientExtra,
} from "@/app/admin/(panel)/ingredientes/actions";
import { ActionSwitch } from "@/components/admin/action-switch";
import { IngredientDialog } from "@/components/admin/catalog-dialogs";
import { DeleteButton } from "@/components/admin/delete-button";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyRow, TBody, THead, Table, Td } from "@/components/admin/table";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminIngredients } from "@/lib/data/catalog-admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Ingredientes" };

export default function IngredientsPage() {
  return (
    <>
      <PageHeader
        title="Ingredientes"
        description="¿Se acabó algo? Desactiva su disponibilidad y deja de ofrecerse como extra al instante."
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <IngredientsTable />
      </Suspense>
    </>
  );
}

async function IngredientsTable() {
  await requireAdmin();
  const [ingredients, settings] = await Promise.all([getAdminIngredients(), getStoreSettingsFresh()]);
  const money = { currency: settings.currency, locale: settings.locale };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <IngredientDialog money={money} />
      </div>
      <Table>
        <THead columns={["Ingrediente", "Precio como extra", "Se ofrece como extra", "Disponible", "En productos", { label: "Acciones", srOnly: true }]} />
        <TBody>
          {ingredients.length === 0 && <EmptyRow colSpan={6}>Aún no hay ingredientes.</EmptyRow>}
          {ingredients.map((ingredient) => (
            <tr key={ingredient.id}>
              <Td>
                <span className={ingredient.isAvailable ? "font-semibold" : "font-semibold text-stone-400 line-through"}>
                  {ingredient.name}
                </span>
                {!ingredient.isAvailable && <span className="ml-2 text-xs font-semibold text-red-600">Agotado</span>}
              </Td>
              <Td className="tabular-nums">{formatMoney(ingredient.extraPrice, money)}</Td>
              <Td>
                <ActionSwitch
                  checked={ingredient.isExtra}
                  action={setIngredientExtra.bind(null, ingredient.id)}
                  label={`Ofrecer ${ingredient.name} como extra`}
                />
              </Td>
              <Td>
                <ActionSwitch
                  checked={ingredient.isAvailable}
                  action={setIngredientAvailable.bind(null, ingredient.id)}
                  label={`${ingredient.name} disponible`}
                  messages={{ on: `${ingredient.name} disponible`, off: `${ingredient.name} marcado como agotado` }}
                />
              </Td>
              <Td className="tabular-nums">{ingredient._count.products}</Td>
              <Td>
                <div className="flex justify-end gap-1">
                  <IngredientDialog ingredient={ingredient} money={money} />
                  <DeleteButton
                    itemName={ingredient.name}
                    action={deleteIngredient.bind(null, ingredient.id)}
                    description={
                      ingredient._count.products > 0
                        ? `También se quitará de ${ingredient._count.products} producto(s). Si solo se acabó, márcalo como no disponible.`
                        : undefined
                    }
                    successMessage="Ingrediente eliminado"
                  />
                </div>
              </Td>
            </tr>
          ))}
        </TBody>
      </Table>
    </div>
  );
}
