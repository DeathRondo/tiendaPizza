"use server";

import { refresh, updateTag } from "next/cache";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { ingredientSchema } from "@/lib/admin/catalog-schemas";
import { requireAdmin } from "@/lib/auth/dal";
import { isUniqueViolation } from "@/lib/data/catalog-admin";
import { CACHE_TAGS } from "@/lib/data/store";
import { prisma } from "@/lib/db";

type Result = { ok: boolean; error?: string };

function revalidateMenu() {
  updateTag(CACHE_TAGS.menu);
  refresh();
}

export async function saveIngredient(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = ingredientSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const { id, ...data } = parsed.data;
  try {
    if (id) await prisma.ingredient.update({ where: { id }, data });
    else await prisma.ingredient.create({ data });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: "Revisa los campos marcados.", fieldErrors: { name: "Ya existe un ingrediente con ese nombre." } };
    }
    throw error;
  }

  revalidateMenu();
  return { ok: true, message: id ? "Ingrediente actualizado" : "Ingrediente creado" };
}

/** Marca un ingrediente como agotado o disponible (uso diario en la cocina). */
export async function setIngredientAvailable(id: number, isAvailable: boolean): Promise<Result> {
  await requireAdmin();
  await prisma.ingredient.update({ where: { id }, data: { isAvailable: Boolean(isAvailable) } });
  revalidateMenu();
  return { ok: true };
}

export async function setIngredientExtra(id: number, isExtra: boolean): Promise<Result> {
  await requireAdmin();
  await prisma.ingredient.update({ where: { id }, data: { isExtra: Boolean(isExtra) } });
  revalidateMenu();
  return { ok: true };
}

/** Elimina el ingrediente (también de los productos que lo usaban). */
export async function deleteIngredient(id: number): Promise<Result> {
  await requireAdmin();
  await prisma.ingredient.delete({ where: { id } });
  revalidateMenu();
  return { ok: true };
}
