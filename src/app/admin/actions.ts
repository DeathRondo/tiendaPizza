"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth/dal";
import { deleteSession } from "@/lib/auth/session";
import { CACHE_TAGS } from "@/lib/data/store";
import { prisma } from "@/lib/db";

export async function logout() {
  await deleteSession();
  redirect("/admin/login");
}

/** Abre o cierra la tienda a nuevos pedidos (disponible para admin y staff). */
export async function setStoreOpen(isOpen: boolean) {
  await requireUser();
  await prisma.storeSettings.upsert({
    where: { id: 1 },
    update: { isOpen: Boolean(isOpen) },
    create: { id: 1, isOpen: Boolean(isOpen) },
  });
  updateTag(CACHE_TAGS.settings);
  refresh();
}
