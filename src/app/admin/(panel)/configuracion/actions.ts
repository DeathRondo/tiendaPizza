"use server";

import { refresh, updateTag } from "next/cache";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { settingsSchema } from "@/lib/admin/schemas";
import { requireAdmin } from "@/lib/auth/dal";
import { CACHE_TAGS } from "@/lib/data/store";
import { prisma } from "@/lib/db";
import { CURRENCY_OPTIONS } from "@/lib/money";

export async function saveSettings(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();

  const parsed = settingsSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const data = parsed.data;
  const locale = CURRENCY_OPTIONS.find((option) => option.currency === data.currency)?.locale ?? "es-US";

  await prisma.storeSettings.upsert({
    where: { id: 1 },
    update: { ...data, locale },
    create: { id: 1, ...data, locale },
  });

  // La tienda muestra la configuración desde la caché: se invalida al instante.
  updateTag(CACHE_TAGS.settings);
  refresh();
  return { ok: true, message: "Configuración guardada" };
}
