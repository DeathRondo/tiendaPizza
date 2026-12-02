import type { Metadata } from "next";
import { Suspense } from "react";

import { SettingsForm } from "@/app/admin/(panel)/configuracion/settings-form";
import { PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/auth/dal";
import { getStoreSettingsFresh } from "@/lib/data/store";

export const metadata: Metadata = { title: "Configuración" };

export default function SettingsPage() {
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Configuración"
        description="Datos de la tienda, entregas, métodos de pago y región."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}

async function SettingsContent() {
  await requireAdmin();
  const settings = await getStoreSettingsFresh();
  return <SettingsForm settings={settings} />;
}
