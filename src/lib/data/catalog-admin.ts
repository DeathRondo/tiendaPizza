import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

/** Consultas del catálogo para el panel (sin caché: siempre datos en vivo). */

export async function getAdminProducts({ categoryId, query }: { categoryId?: number; query?: string }) {
  const search = query?.trim();
  return prisma.product.findMany({
    where: {
      ...(categoryId && { categoryId }),
      ...(search && { name: { contains: search } }),
    },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    include: {
      category: { select: { name: true, isActive: true } },
      sizes: { select: { price: true, size: { select: { name: true } } }, orderBy: { size: { sortOrder: "asc" } } },
      ingredients: { select: { ingredient: { select: { name: true } } }, orderBy: { sortOrder: "asc" } },
    },
  });
}

/** Productos con sus precios, ordenados como en el menú, para el editor de precios. */
export async function getPriceEditorProducts() {
  return prisma.product.findMany({
    orderBy: [{ category: { sortOrder: "asc" } }, { category: { name: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      basePrice: true,
      isAvailable: true,
      category: { select: { id: true, name: true, isActive: true } },
      sizes: {
        select: { id: true, price: true, size: { select: { id: true, name: true, sortOrder: true } } },
        orderBy: { size: { sortOrder: "asc" } },
      },
    },
  });
}

/** Categorías para el menú lateral "Agregar producto". */
export async function getCategoriesForNav() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, isActive: true },
  });
}

export async function getProductForEdit(id: number) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      sizes: true,
      ingredients: { orderBy: { sortOrder: "asc" } },
    },
  });
}

/** Opciones para el formulario de producto. */
export async function getProductFormOptions() {
  const [categories, sizes, ingredients] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, isActive: true, slug: true } }),
    prisma.size.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, description: true, isActive: true } }),
    prisma.ingredient.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, isAvailable: true } }),
  ]);
  return { categories, sizes, ingredients };
}

export async function getAdminCategories() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
}

export async function getAdminSizes() {
  return prisma.size.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { productSizes: true } } },
  });
}

export async function getAdminCrusts() {
  return prisma.crust.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
}

export async function getAdminIngredients() {
  return prisma.ingredient.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
}

export async function getAdminCoupons() {
  return prisma.coupon.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "desc" }] });
}

// ─── Utilidades para las acciones ───────────────────────────────────────────

/** ¿El error es una violación de un índice único (ej. nombre o código repetido)? */
export function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** Devuelve un slug libre: "margarita", "margarita-2", "margarita-3"... */
export async function findFreeSlug(base: string, isTaken: (slug: string) => Promise<boolean>) {
  const root = base || "item";
  for (let attempt = 1; attempt < 100; attempt++) {
    const candidate = attempt === 1 ? root : `${root}-${attempt}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  return `${root}-${Date.now()}`;
}
