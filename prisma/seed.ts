/**
 * Datos iniciales de la tienda: `npm run db:seed`
 *
 * Es seguro ejecutarlo varias veces: cada sección solo crea datos si todavía
 * no existen (nunca borra ni sobrescribe lo que ya cargaste desde el panel).
 */
import "dotenv/config";

import { randomBytes } from "node:crypto";

import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";

import { PrismaClient } from "../src/generated/prisma/client";
import type { OrderStatus, OrderType, PaymentMethod } from "../src/generated/prisma/enums";
import { getStatusFlow } from "../src/lib/order-status";
import { computeDeliveryFee, computeUnitPrice, scaleBySize } from "../src/lib/pricing";

const prisma = new PrismaClient({
  adapter: new PrismaLibSql({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  }),
});

/** Convierte un precio con decimales a centavos: 12.99 → 1299 */
const cents = (amount: number) => Math.round(amount * 100);

// ─── Configuración ──────────────────────────────────────────────────────────

const DELIVERY_FEE = cents(2.5);
const FREE_DELIVERY_THRESHOLD = cents(40);

async function seedSettings() {
  await prisma.storeSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      storeName: "Horno de Piedra",
      tagline: "Pizzas artesanales al horno de piedra, directo a tu puerta.",
      phone: "+1 555 010 2030",
      whatsapp: "+1 555 010 2030",
      email: "hola@hornodepiedra.example",
      address: "Av. Principal 123, Centro",
      openingHours: "Lunes a domingo · 12:00 a 23:00",
      announcement: "🍕 Envío gratis en pedidos desde $40",
      currency: "USD",
      locale: "es-US",
      // Zona horaria del equipo donde se ejecuta el seed (se puede cambiar en el panel).
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      deliveryFee: DELIVERY_FEE,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      minOrderAmount: cents(8),
      estimatedDeliveryMinutes: 40,
      estimatedPickupMinutes: 20,
      acceptCash: true,
      acceptCard: true,
      acceptTransfer: true,
      transferDetails: "Banco Ejemplo · Cuenta 0000-1234-5678 · A nombre de Horno de Piedra",
    },
  });
  console.log("✔ Configuración de la tienda");
}

// ─── Usuarios del panel ─────────────────────────────────────────────────────

async function upsertUser(data: {
  name: string;
  email: string;
  password: string;
  role: "ADMIN" | "STAFF";
}) {
  const email = data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return false;
  await prisma.user.create({
    data: {
      name: data.name,
      email,
      role: data.role,
      passwordHash: await bcrypt.hash(data.password, 12),
    },
  });
  return true;
}

async function seedUsers(withDemoData: boolean) {
  const email = process.env.SEED_ADMIN_EMAIL || "admin@example.com";
  const password = process.env.SEED_ADMIN_PASSWORD || "admin12345";
  if (password.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD debe tener al menos 8 caracteres.");
  }

  const created = await upsertUser({ name: "Administrador", email, password, role: "ADMIN" });
  console.log(created ? `✔ Usuario admin creado: ${email}` : `• El usuario ${email} ya existía`);

  if (withDemoData) {
    const staffCreated = await upsertUser({
      name: "Cocina",
      email: "cocina@example.com",
      password: "cocina12345",
      role: "STAFF",
    });
    if (staffCreated) console.log("✔ Usuario staff de ejemplo creado: cocina@example.com");
  }
}

// ─── Catálogo ───────────────────────────────────────────────────────────────

const CATEGORIES = [
  { slug: "clasicas", name: "Pizzas clásicas", description: "Las de siempre, hechas como se debe." },
  { slug: "especiales", name: "Pizzas especiales", description: "Combinaciones de la casa." },
  { slug: "entradas", name: "Entradas", description: "Para compartir mientras llega la pizza." },
  { slug: "bebidas", name: "Bebidas", description: null },
  { slug: "postres", name: "Postres", description: "El final perfecto." },
] as const;

const SIZES = [
  { key: "personal", name: "Personal", description: "20 cm · 4 porciones", extraMultiplier: 1 },
  { key: "mediana", name: "Mediana", description: "30 cm · 6 porciones", extraMultiplier: 1.5 },
  { key: "familiar", name: "Familiar", description: "40 cm · 8 porciones", extraMultiplier: 2 },
] as const;

type SizeKey = (typeof SIZES)[number]["key"];

const CRUSTS = [
  { name: "Tradicional", description: "Masa esponjosa de fermentación lenta", price: 0 },
  { name: "Delgada y crujiente", description: "Fina, al estilo romano", price: 0 },
  { name: "Borde relleno de queso", description: "Borde con mozzarella derretida", price: cents(1.5) },
] as const;

// [nombre, precio como extra, ¿se ofrece como extra?]
const INGREDIENTS: [string, number, boolean][] = [
  ["Salsa de tomate", 0, false],
  ["Salsa BBQ", cents(0.5), false],
  ["Mozzarella", cents(1.5), true],
  ["Queso parmesano", cents(1.25), true],
  ["Queso cheddar", cents(1.25), true],
  ["Queso azul", cents(1.75), true],
  ["Pepperoni", cents(1.75), true],
  ["Jamón", cents(1.5), true],
  ["Salami", cents(1.75), true],
  ["Tocino", cents(1.75), true],
  ["Pollo a la parrilla", cents(2), true],
  ["Carne molida", cents(2), true],
  ["Piña", cents(1), true],
  ["Champiñones", cents(1.25), true],
  ["Pimiento verde", cents(1), true],
  ["Cebolla morada", cents(0.75), true],
  ["Aceitunas negras", cents(1), true],
  ["Tomate cherry", cents(1), true],
  ["Jalapeños", cents(0.75), true],
  ["Maíz", cents(0.75), true],
  ["Rúcula", cents(1), true],
  ["Albahaca fresca", cents(0.75), true],
  ["Orégano", 0, false],
];

type ProductSeed = {
  name: string;
  slug: string;
  category: (typeof CATEGORIES)[number]["slug"];
  description: string;
  /** Precios por tamaño (personal, mediana, familiar) o precio único. */
  prices: Partial<Record<SizeKey, number>> | number;
  ingredients?: string[];
  /** Ingredientes que NO se pueden quitar (ej. la salsa base). */
  fixed?: string[];
  isCustomizable?: boolean;
  isFeatured?: boolean;
  isVegetarian?: boolean;
  isSpicy?: boolean;
};

const pizzaPrices = (personal: number, mediana: number, familiar: number) => ({
  personal: cents(personal),
  mediana: cents(mediana),
  familiar: cents(familiar),
});

const PRODUCTS: ProductSeed[] = [
  {
    name: "Margarita",
    slug: "margarita",
    category: "clasicas",
    description: "La reina de las pizzas: salsa de tomate, mozzarella fresca y albahaca.",
    prices: pizzaPrices(7.99, 11.99, 14.99),
    ingredients: ["Salsa de tomate", "Mozzarella", "Tomate cherry", "Albahaca fresca", "Orégano"],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
    isVegetarian: true,
  },
  {
    name: "Pepperoni",
    slug: "pepperoni",
    category: "clasicas",
    description: "Generosa capa de pepperoni sobre mozzarella derretida.",
    prices: pizzaPrices(8.99, 13.49, 16.99),
    ingredients: ["Salsa de tomate", "Mozzarella", "Pepperoni", "Orégano"],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
    isFeatured: true,
  },
  {
    name: "Hawaiana",
    slug: "hawaiana",
    category: "clasicas",
    description: "El clásico dulce y salado: jamón y piña.",
    prices: pizzaPrices(8.99, 13.49, 16.99),
    ingredients: ["Salsa de tomate", "Mozzarella", "Jamón", "Piña"],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
  },
  {
    name: "Jamón y champiñones",
    slug: "jamon-y-champinones",
    category: "clasicas",
    description: "Jamón, champiñones salteados y mozzarella.",
    prices: pizzaPrices(8.99, 13.49, 16.99),
    ingredients: ["Salsa de tomate", "Mozzarella", "Jamón", "Champiñones", "Orégano"],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
  },
  {
    name: "Vegetariana",
    slug: "vegetariana",
    category: "clasicas",
    description: "Una huerta en tu pizza: champiñones, pimiento, cebolla, aceitunas y tomate.",
    prices: pizzaPrices(9.49, 13.99, 17.99),
    ingredients: [
      "Salsa de tomate",
      "Mozzarella",
      "Champiñones",
      "Pimiento verde",
      "Cebolla morada",
      "Aceitunas negras",
      "Tomate cherry",
    ],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
    isVegetarian: true,
  },
  {
    name: "Cuatro quesos",
    slug: "cuatro-quesos",
    category: "especiales",
    description: "Mozzarella, parmesano, cheddar y queso azul. Para amantes del queso.",
    prices: pizzaPrices(10.49, 15.49, 19.49),
    ingredients: ["Salsa de tomate", "Mozzarella", "Queso parmesano", "Queso cheddar", "Queso azul"],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
    isFeatured: true,
    isVegetarian: true,
  },
  {
    name: "BBQ Chicken",
    slug: "bbq-chicken",
    category: "especiales",
    description: "Pollo a la parrilla, tocino crocante y cebolla morada sobre salsa BBQ.",
    prices: pizzaPrices(10.99, 15.99, 19.99),
    ingredients: ["Salsa BBQ", "Mozzarella", "Pollo a la parrilla", "Tocino", "Cebolla morada"],
    fixed: ["Salsa BBQ"],
    isCustomizable: true,
    isFeatured: true,
  },
  {
    name: "Mexicana",
    slug: "mexicana",
    category: "especiales",
    description: "Carne molida, jalapeños, pimiento, cebolla y maíz. Con un toque picante.",
    prices: pizzaPrices(10.99, 15.99, 19.99),
    ingredients: [
      "Salsa de tomate",
      "Mozzarella",
      "Carne molida",
      "Jalapeños",
      "Pimiento verde",
      "Cebolla morada",
      "Maíz",
    ],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
    isSpicy: true,
  },
  {
    name: "Diavola",
    slug: "diavola",
    category: "especiales",
    description: "Salami, jalapeños y aceitunas negras para los que se atreven.",
    prices: pizzaPrices(10.49, 15.49, 19.49),
    ingredients: ["Salsa de tomate", "Mozzarella", "Salami", "Jalapeños", "Aceitunas negras"],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
    isSpicy: true,
  },
  {
    name: "Carnívora",
    slug: "carnivora",
    category: "especiales",
    description: "Pepperoni, jamón, tocino, salami y carne molida. Sin miedo.",
    prices: pizzaPrices(11.99, 16.99, 21.49),
    ingredients: [
      "Salsa de tomate",
      "Mozzarella",
      "Pepperoni",
      "Jamón",
      "Tocino",
      "Salami",
      "Carne molida",
    ],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
  },
  {
    name: "Rúcula y parmesano",
    slug: "rucula-y-parmesano",
    category: "especiales",
    description: "Mozzarella, tomate cherry, rúcula fresca y lascas de parmesano.",
    prices: pizzaPrices(10.49, 15.49, 19.49),
    ingredients: ["Salsa de tomate", "Mozzarella", "Tomate cherry", "Rúcula", "Queso parmesano"],
    fixed: ["Salsa de tomate"],
    isCustomizable: true,
    isVegetarian: true,
  },
  {
    name: "Pan de ajo",
    slug: "pan-de-ajo",
    category: "entradas",
    description: "6 piezas de pan horneado con mantequilla de ajo y perejil.",
    prices: cents(4.5),
    isVegetarian: true,
  },
  {
    name: "Palitos de mozzarella",
    slug: "palitos-de-mozzarella",
    category: "entradas",
    description: "6 palitos empanizados con salsa marinara.",
    prices: cents(5.99),
    isVegetarian: true,
  },
  {
    name: "Alitas BBQ",
    slug: "alitas-bbq",
    category: "entradas",
    description: "8 alitas glaseadas en salsa BBQ ahumada.",
    prices: cents(8.99),
  },
  {
    name: "Ensalada César",
    slug: "ensalada-cesar",
    category: "entradas",
    description: "Lechuga romana, crutones, parmesano y aderezo César.",
    prices: cents(6.99),
  },
  {
    name: "Refresco de cola 500 ml",
    slug: "refresco-cola-500",
    category: "bebidas",
    description: "Bien frío.",
    prices: cents(1.99),
    isVegetarian: true,
  },
  {
    name: "Refresco de cola 1.5 L",
    slug: "refresco-cola-1-5",
    category: "bebidas",
    description: "Ideal para compartir.",
    prices: cents(3.49),
    isVegetarian: true,
  },
  {
    name: "Limonada de la casa",
    slug: "limonada",
    category: "bebidas",
    description: "Limonada natural con hierbabuena.",
    prices: cents(2.49),
    isVegetarian: true,
  },
  {
    name: "Agua mineral 500 ml",
    slug: "agua-mineral",
    category: "bebidas",
    description: "Con o sin gas.",
    prices: cents(1.29),
    isVegetarian: true,
  },
  {
    name: "Brownie con helado",
    slug: "brownie-con-helado",
    category: "postres",
    description: "Brownie tibio de chocolate con una bola de helado de vainilla.",
    prices: cents(5.49),
    isVegetarian: true,
  },
  {
    name: "Tiramisú",
    slug: "tiramisu",
    category: "postres",
    description: "Receta clásica italiana con café y mascarpone.",
    prices: cents(5.99),
    isVegetarian: true,
  },
  {
    name: "Pizza dulce de chocolate",
    slug: "pizza-dulce-chocolate",
    category: "postres",
    description: "Masa crujiente con crema de chocolate, fresas y azúcar glas.",
    prices: cents(6.99),
    isVegetarian: true,
  },
];

async function seedCatalog() {
  if ((await prisma.product.count()) > 0) {
    console.log("• El catálogo ya tiene productos: se omite");
    return;
  }

  const categoryIds = new Map<string, number>();
  for (const [index, category] of CATEGORIES.entries()) {
    const created = await prisma.category.create({
      data: { ...category, sortOrder: index },
    });
    categoryIds.set(category.slug, created.id);
  }

  const sizeIds = new Map<SizeKey, number>();
  for (const [index, { key, ...size }] of SIZES.entries()) {
    const created = await prisma.size.create({ data: { ...size, sortOrder: index } });
    sizeIds.set(key, created.id);
  }

  for (const [index, crust] of CRUSTS.entries()) {
    await prisma.crust.create({ data: { ...crust, sortOrder: index } });
  }

  const ingredientIds = new Map<string, number>();
  for (const [name, extraPrice, isExtra] of INGREDIENTS) {
    const created = await prisma.ingredient.create({ data: { name, extraPrice, isExtra } });
    ingredientIds.set(name, created.id);
  }

  for (const [index, product] of PRODUCTS.entries()) {
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Categoría desconocida: ${product.category}`);

    const sizedPrices = typeof product.prices === "number" ? null : product.prices;

    await prisma.product.create({
      data: {
        name: product.name,
        slug: product.slug,
        description: product.description,
        categoryId,
        basePrice: typeof product.prices === "number" ? product.prices : 0,
        isCustomizable: product.isCustomizable ?? false,
        isFeatured: product.isFeatured ?? false,
        isVegetarian: product.isVegetarian ?? false,
        isSpicy: product.isSpicy ?? false,
        sortOrder: index,
        sizes: sizedPrices
          ? {
              create: Object.entries(sizedPrices).map(([key, price]) => ({
                sizeId: sizeIds.get(key as SizeKey)!,
                price: price!,
              })),
            }
          : undefined,
        ingredients: product.ingredients
          ? {
              create: product.ingredients.map((name, position) => {
                const ingredientId = ingredientIds.get(name);
                if (!ingredientId) throw new Error(`Ingrediente desconocido: ${name}`);
                return {
                  ingredientId,
                  sortOrder: position,
                  isRemovable: !(product.fixed ?? []).includes(name),
                };
              }),
            }
          : undefined,
      },
    });
  }

  console.log(
    `✔ Catálogo: ${CATEGORIES.length} categorías, ${SIZES.length} tamaños, ${CRUSTS.length} masas, ` +
      `${INGREDIENTS.length} ingredientes y ${PRODUCTS.length} productos`,
  );
}

// ─── Cupones ────────────────────────────────────────────────────────────────

async function seedCoupons() {
  const coupons = [
    {
      code: "BIENVENIDO10",
      description: "10% de descuento en tu primer pedido",
      discountType: "PERCENTAGE" as const,
      value: 10,
      minOrderAmount: cents(15),
    },
    {
      code: "PIZZA5",
      description: "$5 de descuento en pedidos desde $25",
      discountType: "FIXED" as const,
      value: cents(5),
      minOrderAmount: cents(25),
    },
  ];
  for (const coupon of coupons) {
    await prisma.coupon.upsert({ where: { code: coupon.code }, update: {}, create: coupon });
  }
  console.log(`✔ Cupones: ${coupons.map((c) => c.code).join(", ")}`);
}

// ─── Pedidos de demostración ────────────────────────────────────────────────

/** Generador pseudoaleatorio con semilla: los datos de ejemplo son siempre iguales. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CUSTOMERS = [
  "María González",
  "Carlos Rodríguez",
  "Lucía Fernández",
  "Javier Martínez",
  "Sofía López",
  "Diego Sánchez",
  "Valentina Pérez",
  "Mateo Gómez",
  "Camila Díaz",
  "Andrés Torres",
  "Isabella Ramírez",
  "Santiago Flores",
];

const STREETS = ["Calle Los Olivos", "Av. Central", "Calle 8", "Pasaje Las Rosas", "Av. del Parque"];

async function seedDemoOrders() {
  if ((await prisma.order.count()) > 0) {
    console.log("• Ya existen pedidos: se omiten los pedidos de ejemplo");
    return;
  }

  const random = createRandom(20261201);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  const products = await prisma.product.findMany({
    where: { isAvailable: true },
    include: { sizes: { include: { size: true } } },
  });
  const crusts = await prisma.crust.findMany();
  const extras = await prisma.ingredient.findMany({ where: { isExtra: true } });

  const now = new Date();
  let created = 0;

  for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
    const ordersToday = 3 + Math.floor(random() * 5);

    for (let n = 0; n < ordersToday; n++) {
      const createdAt = new Date(now);
      createdAt.setDate(now.getDate() - daysAgo);
      if (daysAgo === 0) {
        // Pedidos de hoy: repartidos en las últimas 3 horas, para tener pedidos activos.
        createdAt.setTime(now.getTime() - Math.floor(random() * 180) * 60_000);
      } else {
        createdAt.setHours(12 + Math.floor(random() * 10), Math.floor(random() * 60), 0, 0);
      }

      const type: OrderType = random() < 0.7 ? "DELIVERY" : "PICKUP";
      const paymentMethod: PaymentMethod = pick(["CASH", "CARD", "TRANSFER"] as const);

      // Productos del pedido
      const items = [];
      const itemCount = 1 + Math.floor(random() * 3);
      for (let i = 0; i < itemCount; i++) {
        const product = pick(products);
        const productSize = product.sizes.length > 0 ? pick(product.sizes) : null;
        const crust = product.isCustomizable ? pick(crusts) : null;
        const chosenExtras =
          product.isCustomizable && random() < 0.35 ? [pick(extras)] : [];
        const { unitPrice } = computeUnitPrice({
          basePrice: productSize?.price ?? product.basePrice,
          sizeMultiplier: productSize?.size.extraMultiplier ?? 1,
          crustPrice: crust?.price ?? 0,
          extraPrices: chosenExtras.map((extra) => extra.extraPrice),
        });
        const quantity = 1 + Math.floor(random() * 2);
        items.push({
          productId: product.id,
          productName: product.name,
          sizeName: productSize?.size.name ?? null,
          crustName: crust?.name ?? null,
          unitPrice,
          quantity,
          lineTotal: unitPrice * quantity,
          extras: chosenExtras.map((extra) => ({
            name: extra.name,
            price: scaleBySize(extra.extraPrice, productSize?.size.extraMultiplier),
          })),
        });
      }

      const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
      const deliveryFee = computeDeliveryFee(type, subtotal, {
        deliveryFee: DELIVERY_FEE,
        freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      });

      // Estado: los pedidos de días anteriores ya terminaron; los de hoy están en curso.
      const flow = getStatusFlow(type);
      let status: OrderStatus;
      if (daysAgo > 0) {
        status = random() < 0.08 ? "CANCELLED" : "DELIVERED";
      } else {
        status = flow[Math.min(Math.floor(random() * flow.length), flow.length - 1)];
      }
      const reached =
        status === "CANCELLED" ? ["PENDING" as const] : flow.slice(0, flow.indexOf(status) + 1);
      const events = [...reached, ...(status === "CANCELLED" ? ["CANCELLED" as const] : [])].map(
        (eventStatus, index) => ({
          status: eventStatus,
          createdAt: new Date(createdAt.getTime() + index * 8 * 60_000),
        }),
      );

      const customerName = pick(CUSTOMERS);
      await prisma.order.create({
        data: {
          trackingToken: randomBytes(16).toString("base64url"),
          status,
          type,
          customerName,
          customerPhone: `555-01${String(Math.floor(random() * 100)).padStart(2, "0")}`,
          address: type === "DELIVERY" ? `${pick(STREETS)} ${100 + Math.floor(random() * 900)}` : null,
          paymentMethod,
          paymentStatus: status === "DELIVERED" ? "PAID" : "PENDING",
          subtotal,
          deliveryFee,
          discount: 0,
          total: subtotal + deliveryFee,
          createdAt,
          items: {
            create: items.map(({ extras: itemExtras, ...item }) => ({
              ...item,
              extras: itemExtras.length > 0 ? { create: itemExtras } : undefined,
            })),
          },
          statusEvents: { create: events },
        },
      });
      created++;
    }
  }

  console.log(`✔ ${created} pedidos de ejemplo (últimos 7 días)`);
}

// ─── Ejecución ──────────────────────────────────────────────────────────────

async function main() {
  const withDemoData = process.env.SEED_DEMO_ORDERS !== "false";

  console.log("🍕 Cargando datos iniciales...\n");
  await seedSettings();
  await seedUsers(withDemoData);
  await seedCatalog();
  await seedCoupons();
  if (withDemoData) await seedDemoOrders();
  console.log("\n¡Listo!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
