"use server";

import { refresh, updateTag } from "next/cache";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { categorySchema } from "@/lib/admin/catalog-schemas";
import { requireAdmin } from "@/lib/auth/dal";
import { findFreeSlug } from "@/lib/data/catalog-admin";
import { CACHE_TAGS } from "@/lib/data/store";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";

type Result = { ok: boolean; error?: string };

function revalidateMenu() {
  updateTag(CACHE_TAGS.menu);
  refresh();
}

export async function saveCategory(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = categorySchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const { id, ...data } = parsed.data;
  const slug = await findFreeSlug(data.slug || slugify(data.name), async (candidate) => {
    const existing = await prisma.category.findUnique({ where: { slug: candidate }, select: { id: true } });
    return existing !== null && existing.id !== id;
  });

  if (id) await prisma.category.update({ where: { id }, data: { ...data, slug } });
  else await prisma.category.create({ data: { ...data, slug } });

  revalidateMenu();
  return { ok: true, message: id ? "Categoría actualizada" : "Categoría creada" };
}

export async function setCategoryActive(id: number, isActive: boolean): Promise<Result> {
  await requireAdmin();
  await prisma.category.update({ where: { id }, data: { isActive: Boolean(isActive) } });
  revalidateMenu();
  return { ok: true };
}

export async function deleteCategory(id: number): Promise<Result> {
  await requireAdmin();
  const products = await prisma.product.count({ where: { categoryId: id } });
  if (products > 0) {
    return {
      ok: false,
      error: `No se puede eliminar: tiene ${products} producto${products === 1 ? "" : "s"}. Muévelos a otra categoría o desactívala.`,
    };
  }
  await prisma.category.delete({ where: { id } });
  revalidateMenu();
  return { ok: true };
}
