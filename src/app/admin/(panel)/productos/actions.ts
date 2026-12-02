"use server";

import { refresh, updateTag } from "next/cache";

import { formDataToObject, invalidResult, type ActionState } from "@/lib/admin/action-state";
import { productSchema } from "@/lib/admin/catalog-schemas";
import { requireAdmin } from "@/lib/auth/dal";
import { findFreeSlug } from "@/lib/data/catalog-admin";
import { CACHE_TAGS } from "@/lib/data/store";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";

type Result = { ok: boolean; error?: string };

export type SaveProductState = ActionState & { productId?: number };

function revalidateMenu() {
  updateTag(CACHE_TAGS.menu);
  refresh();
}

export async function saveProduct(_previous: SaveProductState, formData: FormData): Promise<SaveProductState> {
  await requireAdmin();
  const parsed = productSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return invalidResult(parsed.error);

  const { id, sizes, ingredients } = parsed.data;
  // Campos que se guardan en Product (lista explícita: nada más llega a la base de datos).
  const data = {
    name: parsed.data.name,
    description: parsed.data.description,
    categoryId: parsed.data.categoryId,
    imageUrl: parsed.data.imageUrl,
    basePrice: parsed.data.basePrice,
    isCustomizable: parsed.data.isCustomizable,
    isAvailable: parsed.data.isAvailable,
    isFeatured: parsed.data.isFeatured,
    isVegetarian: parsed.data.isVegetarian,
    isSpicy: parsed.data.isSpicy,
    sortOrder: parsed.data.sortOrder,
  };

  // Las referencias deben existir (el formulario podría estar desactualizado).
  const [category, validSizes, validIngredients] = await Promise.all([
    prisma.category.findUnique({ where: { id: data.categoryId }, select: { id: true } }),
    prisma.size.count({ where: { id: { in: sizes.map((size) => size.sizeId) } } }),
    prisma.ingredient.count({ where: { id: { in: ingredients.map((item) => item.ingredientId) } } }),
  ]);
  if (!category) return { ok: false, error: "Revisa los campos marcados.", fieldErrors: { categoryId: "La categoría no existe." } };
  if (validSizes !== sizes.length || validIngredients !== ingredients.length) {
    return { ok: false, error: "Algunos tamaños o ingredientes ya no existen. Recarga la página." };
  }

  const slug = await findFreeSlug(parsed.data.slug || slugify(data.name), async (candidate) => {
    const existing = await prisma.product.findUnique({ where: { slug: candidate }, select: { id: true } });
    return existing !== null && existing.id !== id;
  });

  const productId = await prisma.$transaction(async (tx) => {
    const product = id
      ? await tx.product.update({ where: { id }, data: { ...data, slug } })
      : await tx.product.create({ data: { ...data, slug } });

    // Precios por tamaño e ingredientes: se reemplazan por los del formulario.
    await tx.productSize.deleteMany({ where: { productId: product.id } });
    await tx.productIngredient.deleteMany({ where: { productId: product.id } });
    if (sizes.length > 0) {
      await tx.productSize.createMany({
        data: sizes.map((size) => ({ productId: product.id, sizeId: size.sizeId, price: size.price })),
      });
    }
    if (ingredients.length > 0) {
      await tx.productIngredient.createMany({
        data: ingredients.map((item, index) => ({
          productId: product.id,
          ingredientId: item.ingredientId,
          isRemovable: item.isRemovable,
          sortOrder: index,
        })),
      });
    }
    return product.id;
  });

  revalidateMenu();
  return { ok: true, message: id ? "Producto actualizado" : "Producto creado", productId };
}

export async function setProductFlag(
  id: number,
  flag: "isAvailable" | "isFeatured",
  value: boolean,
): Promise<Result> {
  await requireAdmin();
  if (flag !== "isAvailable" && flag !== "isFeatured") return { ok: false, error: "Campo inválido." };
  await prisma.product.update({ where: { id }, data: { [flag]: Boolean(value) } });
  revalidateMenu();
  return { ok: true };
}

/** Los pedidos anteriores conservan el nombre y precio del producto eliminado. */
export async function deleteProduct(id: number): Promise<Result> {
  await requireAdmin();
  await prisma.product.delete({ where: { id } });
  revalidateMenu();
  return { ok: true };
}
