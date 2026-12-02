"use client";

import { Loader2 } from "lucide-react";
import { startTransition, useActionState, type ReactNode } from "react";
import { toast } from "sonner";

import { saveSettings } from "@/app/admin/(panel)/configuracion/actions";
import { Button } from "@/components/ui/button";
import { TextAreaField, TextField, inputStyles } from "@/components/ui/field";
import type { ActionState } from "@/lib/admin/action-state";
import { COMMON_TIME_ZONES } from "@/lib/admin/constants";
import type { StoreSettingsData } from "@/lib/data/store";
import { centsToInputValue, CURRENCY_OPTIONS } from "@/lib/money";

export function SettingsForm({ settings }: { settings: StoreSettingsData }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await saveSettings(previous, formData);
      if (result.ok) toast.success(result.message ?? "Guardado");
      else if (result.error) toast.error(result.error);
      return result;
    },
    {},
  );
  const errors = state.fieldErrors ?? {};
  const money = { currency: settings.currency, locale: settings.locale };
  const moneyValue = (cents: number | null) => (cents === null ? "" : centsToInputValue(cents, money));

  return (
    <form
      // onSubmit en vez de action: así React no vacía los campos si hay un error de validación.
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="space-y-6"
      noValidate
    >
      <Section title="Estado de la tienda" description="Cierra la tienda para dejar de recibir pedidos temporalmente.">
        <Checkbox name="isOpen" defaultChecked={settings.isOpen} label="Tienda abierta (recibiendo pedidos)" />
      </Section>

      <Section
        title="Menú"
        description="Opciones que el cliente ve al armar su pizza."
      >
        <Checkbox
          name="crustSelectionEnabled"
          defaultChecked={settings.crustSelectionEnabled}
          label="Permitir elegir el tipo de masa"
        />
        <p className="mt-2 text-xs text-stone-500">
          Si está desactivado, no se muestra la elección y las pizzas se preparan con la masa por
          defecto: la primera activa en Catálogo → Masas (Tradicional).
        </p>
      </Section>

      <Section title="General">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Nombre de la tienda" name="storeName" defaultValue={settings.storeName} error={errors.storeName} required maxLength={60} />
          <TextField label="Eslogan" name="tagline" defaultValue={settings.tagline ?? ""} error={errors.tagline} optional maxLength={160} hint="Se muestra como título en la página principal." />
          <TextField label="Anuncio destacado" name="announcement" defaultValue={settings.announcement ?? ""} error={errors.announcement} optional maxLength={160} className="sm:col-span-2" hint="Aparece en la barra superior de la tienda. Déjalo vacío para ocultarla." />
        </div>
      </Section>

      <Section title="Contacto">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Teléfono" name="phone" type="tel" defaultValue={settings.phone ?? ""} error={errors.phone} optional maxLength={30} />
          <TextField label="WhatsApp" name="whatsapp" type="tel" defaultValue={settings.whatsapp ?? ""} error={errors.whatsapp} optional maxLength={30} hint="Con código de país, ej. +52 55 1234 5678." />
          <TextField label="Correo electrónico" name="email" type="email" defaultValue={settings.email ?? ""} error={errors.email} optional maxLength={120} />
          <TextField label="Horario de atención" name="openingHours" defaultValue={settings.openingHours ?? ""} error={errors.openingHours} optional maxLength={120} placeholder="Lunes a domingo · 12:00 a 23:00" />
          <TextField label="Dirección del local" name="address" defaultValue={settings.address ?? ""} error={errors.address} optional maxLength={200} className="sm:col-span-2" />
        </div>
      </Section>

      <Section title="Entregas">
        <div className="grid gap-3 sm:grid-cols-2">
          <Checkbox name="deliveryEnabled" defaultChecked={settings.deliveryEnabled} label="Envío a domicilio" />
          <Checkbox name="pickupEnabled" defaultChecked={settings.pickupEnabled} label="Retiro en el local" error={errors.pickupEnabled} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <TextField label="Costo de envío" name="deliveryFee" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={moneyValue(settings.deliveryFee)} error={errors.deliveryFee} />
          <TextField label="Envío gratis desde" name="freeDeliveryThreshold" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={moneyValue(settings.freeDeliveryThreshold)} error={errors.freeDeliveryThreshold} optional hint="Vacío = nunca." />
          <TextField label="Pedido mínimo" name="minOrderAmount" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={moneyValue(settings.minOrderAmount)} error={errors.minOrderAmount} />
          <TextField label="Tiempo de entrega (min)" name="estimatedDeliveryMinutes" type="number" min={5} max={240} defaultValue={settings.estimatedDeliveryMinutes} error={errors.estimatedDeliveryMinutes} />
          <TextField label="Tiempo para retiro (min)" name="estimatedPickupMinutes" type="number" min={5} max={240} defaultValue={settings.estimatedPickupMinutes} error={errors.estimatedPickupMinutes} />
        </div>
      </Section>

      <Section title="Métodos de pago" description="El pago en línea llegará con la pasarela de pagos.">
        <div className="grid gap-3 sm:grid-cols-3">
          <Checkbox name="acceptCash" defaultChecked={settings.acceptCash} label="Efectivo" error={errors.acceptCash} />
          <Checkbox name="acceptCard" defaultChecked={settings.acceptCard} label="Tarjeta al recibir" />
          <Checkbox name="acceptTransfer" defaultChecked={settings.acceptTransfer} label="Transferencia" />
        </div>
        <TextAreaField label="Datos para transferencias" name="transferDetails" defaultValue={settings.transferDetails ?? ""} error={errors.transferDetails} optional rows={2} maxLength={300} className="mt-4" placeholder="Banco, número de cuenta, titular…" />
      </Section>

      <Section title="Región">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="currency" className="mb-1.5 block text-sm font-medium">Moneda</label>
            <select id="currency" name="currency" defaultValue={settings.currency} className={inputStyles}>
              {CURRENCY_OPTIONS.map((option) => (
                <option key={option.currency} value={option.currency}>{option.label}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-stone-500">Cambiar la moneda no convierte los precios ya cargados.</p>
          </div>
          <div>
            <TextField label="Zona horaria" name="timeZone" list="zonas-horarias" defaultValue={settings.timeZone} error={errors.timeZone} hint="Se usa para calcular las ventas del día." />
            <datalist id="zonas-horarias">
              {COMMON_TIME_ZONES.map((zone) => <option key={zone} value={zone} />)}
            </datalist>
          </div>
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex justify-end border-t border-stone-200 bg-stone-50/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Guardar cambios
        </Button>
      </div>
    </form>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {description && <p className="text-sm text-stone-500">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Checkbox({ name, label, defaultChecked, error }: { name: string; label: string; defaultChecked: boolean; error?: string }) {
  return (
    <div>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 px-4 py-3 text-sm font-medium has-checked:border-basil-500 has-checked:bg-basil-50">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 rounded accent-basil-600" />
        {label}
      </label>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
