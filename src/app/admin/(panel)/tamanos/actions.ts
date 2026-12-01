"use server";

import { refresh, updateTag } from "next/cache";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { sizeSchema } from "@/lib/admin/catalog-schemas";
import { requireAdmin } from "@/lib/auth/dal";
import { CACHE_TAGS } from "@/lib/data/store";
import { prisma } from "@/lib/db";

type Result = { ok: boolean; error?: string };

function revalidateMenu() {
  updateTag(CACHE_TAGS.menu);
  refresh();
}

export async function saveSize(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = sizeSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const { id, ...data } = parsed.data;
  if (id) await prisma.size.update({ where: { id }, data });
  else await prisma.size.create({ data });

  revalidateMenu();
  return { ok: true, message: id ? "Tamaño actualizado" : "Tamaño creado" };
}

export async function setSizeActive(id: number, isActive: boolean): Promise<Result> {
  await requireAdmin();
  await prisma.size.update({ where: { id }, data: { isActive: Boolean(isActive) } });
  revalidateMenu();
  return { ok: true };
}

/** Elimina el tamaño y los precios que tenía cada producto para él. */
export async function deleteSize(id: number): Promise<Result> {
  await requireAdmin();
  await prisma.size.delete({ where: { id } });
  revalidateMenu();
  return { ok: true };
}
