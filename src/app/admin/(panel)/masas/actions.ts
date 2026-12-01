"use server";

import { refresh, updateTag } from "next/cache";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { crustSchema } from "@/lib/admin/catalog-schemas";
import { requireAdmin } from "@/lib/auth/dal";
import { CACHE_TAGS } from "@/lib/data/store";
import { prisma } from "@/lib/db";

type Result = { ok: boolean; error?: string };

function revalidateMenu() {
  updateTag(CACHE_TAGS.menu);
  refresh();
}

export async function saveCrust(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = crustSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const { id, ...data } = parsed.data;
  if (id) await prisma.crust.update({ where: { id }, data });
  else await prisma.crust.create({ data });

  revalidateMenu();
  return { ok: true, message: id ? "Masa actualizada" : "Masa creada" };
}

export async function setCrustActive(id: number, isActive: boolean): Promise<Result> {
  await requireAdmin();
  await prisma.crust.update({ where: { id }, data: { isActive: Boolean(isActive) } });
  revalidateMenu();
  return { ok: true };
}

export async function deleteCrust(id: number): Promise<Result> {
  await requireAdmin();
  await prisma.crust.delete({ where: { id } });
  revalidateMenu();
  return { ok: true };
}
