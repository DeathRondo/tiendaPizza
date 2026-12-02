import "server-only";

import { connection } from "next/server";

import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import {
  addDaysInTimeZone,
  dayKeyInTimeZone,
  isValidTimeZone,
  startOfDayInTimeZone,
} from "@/lib/time";

/** Lecturas del panel: siempre sin caché (datos en vivo). */

export const ACTIVE_STATUSES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
];

const notCancelled = { status: { not: "CANCELLED" } } satisfies Prisma.OrderWhereInput;

// ─── Dashboard ──────────────────────────────────────────────────────────────

export async function getDashboardData(timeZoneSetting: string) {
  await connection(); // Usa la hora actual: se calcula en cada petición.
  const timeZone = isValidTimeZone(timeZoneSetting) ? timeZoneSetting : "UTC";
  const todayStart = startOfDayInTimeZone(new Date(), timeZone);
  const yesterdayStart = addDaysInTimeZone(todayStart, -1, timeZone);
  const weekStart = addDaysInTimeZone(todayStart, -6, timeZone);

  const [today, yesterday, activeOrders, weekOrders, topProducts, recentOrders] = await Promise.all([
    prisma.order.aggregate({
      where: { createdAt: { gte: todayStart }, ...notCancelled },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: { createdAt: { gte: yesterdayStart, lt: todayStart }, ...notCancelled },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.count({ where: { status: { in: ACTIVE_STATUSES } } }),
    prisma.order.findMany({
      where: { createdAt: { gte: weekStart }, ...notCancelled },
      select: { createdAt: true, total: true },
    }),
    prisma.orderItem.groupBy({
      by: ["productName"],
      where: { order: { createdAt: { gte: weekStart }, ...notCancelled } },
      _sum: { quantity: true, lineTotal: true },
      orderBy: [{ _sum: { quantity: "desc" } }, { _sum: { lineTotal: "desc" } }],
      take: 5,
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        customerName: true,
        type: true,
        status: true,
        total: true,
        createdAt: true,
      },
    }),
  ]);

  // Ventas por día (en la zona horaria de la tienda)
  const dayLabel = new Intl.DateTimeFormat("es", { weekday: "short", day: "numeric", timeZone });
  const days = Array.from({ length: 7 }, (_, index) => {
    const start = addDaysInTimeZone(weekStart, index, timeZone);
    return { key: dayKeyInTimeZone(start, timeZone), label: dayLabel.format(start), total: 0, orders: 0 };
  });
  const byKey = new Map(days.map((day) => [day.key, day]));
  for (const order of weekOrders) {
    const day = byKey.get(dayKeyInTimeZone(order.createdAt, timeZone));
    if (day) {
      day.total += order.total;
      day.orders += 1;
    }
  }

  const todaySales = today._sum.total ?? 0;
  return {
    today: {
      sales: todaySales,
      orders: today._count,
      averageTicket: today._count > 0 ? Math.round(todaySales / today._count) : 0,
    },
    yesterday: { sales: yesterday._sum.total ?? 0, orders: yesterday._count },
    activeOrders,
    salesByDay: days,
    topProducts: topProducts.map((product) => ({
      name: product.productName,
      quantity: product._sum.quantity ?? 0,
      revenue: product._sum.lineTotal ?? 0,
    })),
    recentOrders,
  };
}

// ─── Pedidos ────────────────────────────────────────────────────────────────

export const ORDERS_PAGE_SIZE = 20;

export type OrderListFilter = "activos" | "todos" | OrderStatus;

export async function getOrders({
  filter,
  query,
  page,
}: {
  filter: OrderListFilter;
  query: string;
  page: number;
}) {
  const where: Prisma.OrderWhereInput = {};
  if (filter === "activos") where.status = { in: ACTIVE_STATUSES };
  else if (filter !== "todos") where.status = filter;

  const search = query.trim();
  if (search) {
    const number = Number(search.replace(/^#/, ""));
    where.OR = [
      ...(Number.isSafeInteger(number) && number > 0 ? [{ id: number }] : []),
      { customerName: { contains: search } },
      { customerPhone: { contains: search } },
    ];
  }

  const [orders, total, countsByStatus] = await Promise.all([
    prisma.order.findMany({
      where,
      // Activos: los más antiguos primero (es la cola de trabajo); el resto, los más nuevos.
      orderBy: { createdAt: filter === "activos" ? "asc" : "desc" },
      skip: (page - 1) * ORDERS_PAGE_SIZE,
      take: ORDERS_PAGE_SIZE,
      select: {
        id: true,
        customerName: true,
        customerPhone: true,
        type: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        total: true,
        createdAt: true,
        _count: { select: { items: true } },
        // Solo si existe: nunca traer la imagen en un listado.
        transferProof: { select: { id: true } },
      },
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);

  const counts = Object.fromEntries(countsByStatus.map((row) => [row.status, row._count])) as Partial<
    Record<OrderStatus, number>
  >;

  return {
    orders,
    total,
    pageCount: Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE)),
    counts,
  };
}

export async function getOrderDetail(id: number) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { extras: true }, orderBy: { id: "asc" } },
      statusEvents: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { name: true } } },
      },
      // Sin los bytes: la imagen se sirve desde /admin/pedidos/[id]/comprobante.
      transferProof: { select: { size: true, updatedAt: true } },
    },
  });
}

// ─── Usuarios ───────────────────────────────────────────────────────────────

export async function getUsers() {
  return prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });
}
