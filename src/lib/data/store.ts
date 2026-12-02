import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "@/lib/db";

/**
 * Lecturas públicas de la tienda (menú y configuración).
 *
 * Usan `"use cache"`: el resultado se incluye en el HTML prerenderado y se
 * reutiliza entre visitas. El panel de administración invalida estas etiquetas
 * con `updateTag()` al guardar cambios, así la tienda se actualiza al instante.
 * Además se refrescan solas cada pocos minutos (`cacheLife("minutes")`), por si
 * la base de datos se modifica por fuera del panel (seed, Prisma Studio...).
 */
export const CACHE_TAGS = {
  menu: "menu",
  settings: "settings",
} as const;

// ─── Configuración ──────────────────────────────────────────────────────────

export type StoreSettingsData = {
  storeName: string;
  tagline: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  openingHours: string | null;
  announcement: string | null;
  currency: string;
  locale: string;
  timeZone: string;
  isOpen: boolean;
  crustSelectionEnabled: boolean;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  deliveryFee: number;
  freeDeliveryThreshold: number | null;
  minOrderAmount: number;
  estimatedDeliveryMinutes: number;
  estimatedPickupMinutes: number;
  acceptCash: boolean;
  acceptCard: boolean;
  acceptTransfer: boolean;
  transferDetails: string | null;
};

/** Valores por defecto si la base de datos aún no tiene configuración. */
const DEFAULT_SETTINGS: StoreSettingsData = {
  storeName: "Mi Pizzería",
  tagline: null,
  phone: null,
  whatsapp: null,
  email: null,
  address: null,
  openingHours: null,
  announcement: null,
  currency: "USD",
  locale: "es-US",
  timeZone: "UTC",
  isOpen: true,
  crustSelectionEnabled: false,
  deliveryEnabled: true,
  pickupEnabled: true,
  deliveryFee: 0,
  freeDeliveryThreshold: null,
  minOrderAmount: 0,
  estimatedDeliveryMinutes: 40,
  estimatedPickupMinutes: 20,
  acceptCash: true,
  acceptCard: true,
  acceptTransfer: false,
  transferDetails: null,
};

async function readStoreSettings(): Promise<StoreSettingsData> {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  if (!settings) return DEFAULT_SETTINGS;

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, updatedAt, ...data } = settings;
  return data;
}

/** Configuración cacheada, para mostrar en la tienda. */
export async function getStoreSettings(): Promise<StoreSettingsData> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.settings);
  return readStoreSettings();
}

/** Configuración siempre actualizada (sin caché), para validar pedidos en el servidor. */
export async function getStoreSettingsFresh(): Promise<StoreSettingsData> {
  return readStoreSettings();
}

// ─── Menú ───────────────────────────────────────────────────────────────────

export type MenuProduct = {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  categorySlug: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  isCustomizable: boolean;
  hasSizes: boolean;
  /** Precio más bajo: el del tamaño más barato o el precio único. */
  fromPrice: number;
  /** Nombres de los ingredientes base (para la ilustración). */
  toppings: string[];
};

export type MenuCategory = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  products: MenuProduct[];
};

export async function getMenu(): Promise<MenuCategory[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.menu);

  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      products: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          sizes: { where: { size: { isActive: true } }, select: { price: true } },
          ingredients: {
            orderBy: { sortOrder: "asc" },
            select: { ingredient: { select: { name: true } } },
          },
        },
      },
    },
  });

  return categories
    .map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      products: category.products.map((product) => {
        const sizePrices = product.sizes.map((size) => size.price);
        return {
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          imageUrl: product.imageUrl,
          categorySlug: category.slug,
          isAvailable: product.isAvailable,
          isFeatured: product.isFeatured,
          isVegetarian: product.isVegetarian,
          isSpicy: product.isSpicy,
          isCustomizable: product.isCustomizable,
          hasSizes: sizePrices.length > 0,
          fromPrice: sizePrices.length > 0 ? Math.min(...sizePrices) : product.basePrice,
          toppings: product.ingredients.map((item) => item.ingredient.name),
        };
      }),
    }))
    .filter((category) => category.products.length > 0);
}

// ─── Detalle de producto ────────────────────────────────────────────────────

export type ProductDetail = {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  basePrice: number;
  isAvailable: boolean;
  isCustomizable: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  category: { name: string; slug: string };
  sizes: {
    id: number;
    name: string;
    description: string | null;
    price: number;
    extraMultiplier: number;
  }[];
  ingredients: { id: number; name: string; isRemovable: boolean }[];
};

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.menu);

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: { select: { name: true, slug: true, isActive: true } },
      sizes: {
        where: { size: { isActive: true } },
        include: { size: true },
        orderBy: { size: { sortOrder: "asc" } },
      },
      ingredients: { include: { ingredient: true }, orderBy: { sortOrder: "asc" } },
    },
  });

  if (!product || !product.category.isActive) return null;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    imageUrl: product.imageUrl,
    basePrice: product.basePrice,
    isAvailable: product.isAvailable,
    isCustomizable: product.isCustomizable,
    isVegetarian: product.isVegetarian,
    isSpicy: product.isSpicy,
    category: { name: product.category.name, slug: product.category.slug },
    sizes: product.sizes.map(({ size, price }) => ({
      id: size.id,
      name: size.name,
      description: size.description,
      price,
      extraMultiplier: size.extraMultiplier,
    })),
    ingredients: product.ingredients.map(({ ingredient, isRemovable }) => ({
      id: ingredient.id,
      name: ingredient.name,
      isRemovable,
    })),
  };
}

export type CustomizationOptions = {
  crusts: { id: number; name: string; description: string | null; price: number }[];
  extras: { id: number; name: string; price: number }[];
};

/** Masas y extras disponibles para los productos personalizables. */
export async function getCustomizationOptions(): Promise<CustomizationOptions> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.menu);

  const [crusts, extras] = await Promise.all([
    prisma.crust.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, description: true, price: true },
    }),
    prisma.ingredient.findMany({
      where: { isExtra: true, isAvailable: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, extraPrice: true },
    }),
  ]);

  return {
    crusts,
    extras: extras.map((extra) => ({ id: extra.id, name: extra.name, price: extra.extraPrice })),
  };
}
