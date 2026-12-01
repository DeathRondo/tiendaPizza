"use client";

import { Pencil, Plus } from "lucide-react";

import { saveCategory } from "@/app/admin/(panel)/categorias/actions";
import { saveCoupon } from "@/app/admin/(panel)/cupones/actions";
import { saveIngredient } from "@/app/admin/(panel)/ingredientes/actions";
import { saveCrust } from "@/app/admin/(panel)/masas/actions";
import { saveSize } from "@/app/admin/(panel)/tamanos/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { TextAreaField, TextField, inputStyles } from "@/components/ui/field";
import { centsToInputValue, type MoneyFormat } from "@/lib/money";

/** Botón del diálogo: "Nuevo X" al crear, ícono de lápiz al editar. */
function dialogTrigger(editing: boolean, createLabel: string, itemName?: string) {
  return editing
    ? { label: <Pencil className="size-4" />, variant: "ghost" as const, size: "sm" as const, ariaLabel: `Editar ${itemName}` }
    : { label: <><Plus className="size-4" aria-hidden /> {createLabel}</> };
}

function CheckboxField({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 rounded accent-brand-600" />
      {label}
    </label>
  );
}

const moneyInputProps = { type: "number", min: 0, step: "0.01", inputMode: "decimal" } as const;

// ─── Categoría ──────────────────────────────────────────────────────────────

type CategoryData = { id: number; name: string; slug: string; description: string | null; sortOrder: number; isActive: boolean };

export function CategoryDialog({ category }: { category?: CategoryData }) {
  return (
    <FormDialog
      trigger={dialogTrigger(Boolean(category), "Nueva categoría", category?.name)}
      title={category ? `Editar "${category.name}"` : "Nueva categoría"}
      action={saveCategory}
    >
      {(state) => (
        <>
          {category && <input type="hidden" name="id" value={category.id} />}
          <TextField label="Nombre" name="name" defaultValue={category?.name} required maxLength={60} error={state.fieldErrors?.name} />
          <TextField
            label="Slug (URL)"
            name="slug"
            defaultValue={category?.slug}
            optional
            maxLength={80}
            error={state.fieldErrors?.slug}
            hint="Se usa en el menú (ej. /#pizzas-especiales). Si lo dejas vacío, se genera del nombre."
          />
          <TextAreaField label="Descripción" name="description" defaultValue={category?.description ?? ""} optional rows={2} maxLength={200} error={state.fieldErrors?.description} />
          <TextField label="Orden" name="sortOrder" type="number" min={0} defaultValue={category?.sortOrder ?? 0} error={state.fieldErrors?.sortOrder} hint="Las categorías se muestran de menor a mayor." />
          <CheckboxField name="isActive" label="Visible en la tienda" defaultChecked={category?.isActive ?? true} />
        </>
      )}
    </FormDialog>
  );
}

// ─── Tamaño ─────────────────────────────────────────────────────────────────

type SizeData = { id: number; name: string; description: string | null; extraMultiplier: number; sortOrder: number; isActive: boolean };

export function SizeDialog({ size }: { size?: SizeData }) {
  return (
    <FormDialog
      trigger={dialogTrigger(Boolean(size), "Nuevo tamaño", size?.name)}
      title={size ? `Editar "${size.name}"` : "Nuevo tamaño"}
      description="El precio de cada pizza por tamaño se define en el producto."
      action={saveSize}
    >
      {(state) => (
        <>
          {size && <input type="hidden" name="id" value={size.id} />}
          <TextField label="Nombre" name="name" defaultValue={size?.name} required maxLength={40} placeholder="Mediana" error={state.fieldErrors?.name} />
          <TextField label="Descripción" name="description" defaultValue={size?.description ?? ""} optional maxLength={80} placeholder="30 cm · 6 porciones" error={state.fieldErrors?.description} />
          <TextField
            label="Factor para extras y masas"
            name="extraMultiplier"
            type="number"
            min={0.1}
            max={10}
            step="0.05"
            defaultValue={size?.extraMultiplier ?? 1}
            error={state.fieldErrors?.extraMultiplier}
            hint="Multiplica el precio de los extras y del borde especial. Ej: 1.5 → un extra de $1.00 cuesta $1.50."
          />
          <TextField label="Orden" name="sortOrder" type="number" min={0} defaultValue={size?.sortOrder ?? 0} error={state.fieldErrors?.sortOrder} />
          <CheckboxField name="isActive" label="Disponible" defaultChecked={size?.isActive ?? true} />
        </>
      )}
    </FormDialog>
  );
}

// ─── Masa ───────────────────────────────────────────────────────────────────

type CrustData = { id: number; name: string; description: string | null; price: number; sortOrder: number; isActive: boolean };

export function CrustDialog({ crust, money }: { crust?: CrustData; money: MoneyFormat }) {
  return (
    <FormDialog
      trigger={dialogTrigger(Boolean(crust), "Nueva masa", crust?.name)}
      title={crust ? `Editar "${crust.name}"` : "Nueva masa"}
      action={saveCrust}
    >
      {(state) => (
        <>
          {crust && <input type="hidden" name="id" value={crust.id} />}
          <TextField label="Nombre" name="name" defaultValue={crust?.name} required maxLength={60} placeholder="Borde relleno de queso" error={state.fieldErrors?.name} />
          <TextField label="Descripción" name="description" defaultValue={crust?.description ?? ""} optional maxLength={120} error={state.fieldErrors?.description} />
          <TextField
            label="Recargo"
            name="price"
            {...moneyInputProps}
            defaultValue={centsToInputValue(crust?.price ?? 0, money)}
            error={state.fieldErrors?.price}
            hint="0 = sin costo. Se multiplica por el factor del tamaño elegido."
          />
          <TextField label="Orden" name="sortOrder" type="number" min={0} defaultValue={crust?.sortOrder ?? 0} error={state.fieldErrors?.sortOrder} />
          <CheckboxField name="isActive" label="Disponible" defaultChecked={crust?.isActive ?? true} />
        </>
      )}
    </FormDialog>
  );
}

// ─── Ingrediente ────────────────────────────────────────────────────────────

type IngredientData = { id: number; name: string; extraPrice: number; isExtra: boolean; isAvailable: boolean };

export function IngredientDialog({ ingredient, money }: { ingredient?: IngredientData; money: MoneyFormat }) {
  return (
    <FormDialog
      trigger={dialogTrigger(Boolean(ingredient), "Nuevo ingrediente", ingredient?.name)}
      title={ingredient ? `Editar "${ingredient.name}"` : "Nuevo ingrediente"}
      action={saveIngredient}
    >
      {(state) => (
        <>
          {ingredient && <input type="hidden" name="id" value={ingredient.id} />}
          <TextField label="Nombre" name="name" defaultValue={ingredient?.name} required maxLength={60} error={state.fieldErrors?.name} />
          <TextField
            label="Precio como extra"
            name="extraPrice"
            {...moneyInputProps}
            defaultValue={centsToInputValue(ingredient?.extraPrice ?? 0, money)}
            error={state.fieldErrors?.extraPrice}
            hint="Precio base; se multiplica por el factor del tamaño."
          />
          <CheckboxField name="isExtra" label="Ofrecer como extra en las pizzas" defaultChecked={ingredient?.isExtra ?? true} />
          <CheckboxField name="isAvailable" label="Disponible (hay stock)" defaultChecked={ingredient?.isAvailable ?? true} />
        </>
      )}
    </FormDialog>
  );
}

// ─── Cupón ──────────────────────────────────────────────────────────────────

export type CouponFormData = {
  id: number;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  /** Porcentaje o monto ya convertido a texto para el input. */
  valueInput: string;
  minOrderAmount: number;
  maxUses: number | null;
  /** Fechas "AAAA-MM-DD" en la zona horaria de la tienda. */
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
};

export function CouponDialog({ coupon, money }: { coupon?: CouponFormData; money: MoneyFormat }) {
  return (
    <FormDialog
      trigger={dialogTrigger(Boolean(coupon), "Nuevo cupón", coupon?.code)}
      title={coupon ? `Editar ${coupon.code}` : "Nuevo cupón"}
      description="Los clientes lo ingresan en el checkout."
      action={saveCoupon}
    >
      {(state) => (
        <>
          {coupon && <input type="hidden" name="id" value={coupon.id} />}
          <TextField
            label="Código"
            name="code"
            defaultValue={coupon?.code}
            required
            maxLength={30}
            className="[&_input]:uppercase"
            placeholder="VERANO20"
            error={state.fieldErrors?.code}
          />
          <TextField label="Descripción" name="description" defaultValue={coupon?.description ?? ""} optional maxLength={120} error={state.fieldErrors?.description} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="discountType" className="mb-1.5 block text-sm font-medium">Tipo</label>
              <select id="discountType" name="discountType" defaultValue={coupon?.discountType ?? "PERCENTAGE"} className={inputStyles}>
                <option value="PERCENTAGE">Porcentaje (%)</option>
                <option value="FIXED">Monto fijo</option>
              </select>
            </div>
            <TextField label="Valor" name="value" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={coupon?.valueInput ?? ""} required error={state.fieldErrors?.value} placeholder="10" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Pedido mínimo" name="minOrderAmount" {...moneyInputProps} defaultValue={centsToInputValue(coupon?.minOrderAmount ?? 0, money)} error={state.fieldErrors?.minOrderAmount} />
            <TextField label="Usos máximos" name="maxUses" type="number" min={1} defaultValue={coupon?.maxUses ?? ""} optional error={state.fieldErrors?.maxUses} hint="Vacío = sin límite." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Desde" name="startsAt" type="date" defaultValue={coupon?.startsAt ?? ""} optional error={state.fieldErrors?.startsAt} />
            <TextField label="Hasta (incluido)" name="expiresAt" type="date" defaultValue={coupon?.expiresAt ?? ""} optional error={state.fieldErrors?.expiresAt} />
          </div>
          <CheckboxField name="isActive" label="Activo" defaultChecked={coupon?.isActive ?? true} />
        </>
      )}
    </FormDialog>
  );
}
