"use server";

import { randomBytes } from "node:crypto";

import { findCouponByCode, loadCatalogSnapshot } from "@/lib/data/checkout";
import { getStoreSettingsFresh, type StoreSettingsData } from "@/lib/data/store";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import {
  buildQuote,
  placeOrderSchema,
  quoteInputSchema,
  type CatalogSnapshot,
  type CheckoutItemInput,
  type Quote,
} from "@/lib/orders/checkout";

/**
 * Aplica las opciones del menú configuradas en el panel. Si la elección de masa
 * está desactivada, se ignora la masa que envíe el navegador (se usa la masa
 * por defecto) y no se exige elegir una.
 */
function applyMenuSettings(
  items: CheckoutItemInput[],
  catalog: CatalogSnapshot,
  settings: StoreSettingsData,
) {
  if (settings.crustSelectionEnabled) return { items, catalog };
  return {
    items: items.map((item) => ({ ...item, crustId: null })),
    catalog: { ...catalog, crusts: new Map() },
  };
}

export type QuoteResult = { ok: true; quote: Quote } | { ok: false; error: string };

/**
 * Cotiza el carrito con los precios vigentes: valida cada producto, aplica el
 * cupón y calcula el envío. El checkout la usa para mostrar el resumen real.
 */
export async function getCheckoutQuote(input: unknown): Promise<QuoteResult> {
  const parsed = quoteInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "El carrito tiene datos inválidos." };

  const { type, couponCode } = parsed.data;
  const [settings, loadedCatalog, coupon] = await Promise.all([
    getStoreSettingsFresh(),
    loadCatalogSnapshot(parsed.data.items),
    couponCode ? findCouponByCode(couponCode) : null,
  ]);
  const { items, catalog } = applyMenuSettings(parsed.data.items, loadedCatalog, settings);

  const quote = buildQuote({
    items,
    type,
    catalog,
    settings,
    coupon,
    couponCode,
    formatAmount: (cents) => formatMoney(cents, settings),
  });
  return { ok: true, quote };
}

export type PlaceOrderResult =
  | { ok: true; orderId: number; trackingToken: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string>; quote?: Quote };

class CouponLimitReachedError extends Error {}

/** Crea el pedido. Todos los precios se recalculan aquí, en el servidor. */
export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return { ok: false, error: "Revisa los datos marcados en el formulario.", fieldErrors };
  }

  const data = parsed.data;
  const settings = await getStoreSettingsFresh();
  const format = (cents: number) => formatMoney(cents, settings);

  if (!settings.isOpen) {
    return { ok: false, error: "La tienda está cerrada en este momento. Intenta más tarde." };
  }
  if (data.type === "DELIVERY" && !settings.deliveryEnabled) {
    return { ok: false, error: "El envío a domicilio no está disponible en este momento." };
  }
  if (data.type === "PICKUP" && !settings.pickupEnabled) {
    return { ok: false, error: "El retiro en local no está disponible en este momento." };
  }
  const paymentAccepted = {
    CASH: settings.acceptCash,
    CARD: settings.acceptCard,
    TRANSFER: settings.acceptTransfer,
  }[data.paymentMethod];
  if (!paymentAccepted) {
    return {
      ok: false,
      error: "Ese método de pago no está disponible.",
      fieldErrors: { paymentMethod: "Elige otro método de pago." },
    };
  }

  const [loadedCatalog, coupon] = await Promise.all([
    loadCatalogSnapshot(data.items),
    data.couponCode ? findCouponByCode(data.couponCode) : null,
  ]);
  const { items, catalog } = applyMenuSettings(data.items, loadedCatalog, settings);
  const quote = buildQuote({
    items,
    type: data.type,
    catalog,
    settings,
    coupon,
    couponCode: data.couponCode,
    formatAmount: format,
  });

  if (quote.issues.length > 0) {
    return {
      ok: false,
      error: "Algunos productos de tu carrito cambiaron o ya no están disponibles.",
      quote,
    };
  }
  if (quote.couponError) {
    return { ok: false, error: quote.couponError, fieldErrors: { couponCode: quote.couponError }, quote };
  }
  if (!quote.meetsMinimum) {
    return { ok: false, error: `El pedido mínimo es de ${format(settings.minOrderAmount)}.`, quote };
  }
  if (data.paymentMethod === "CASH" && data.cashChangeFor && data.cashChangeFor < quote.total) {
    return {
      ok: false,
      error: "El monto con el que pagas debe cubrir el total del pedido.",
      fieldErrors: { cashChangeFor: `Debe ser de al menos ${format(quote.total)}.` },
      quote,
    };
  }

  try {
    const order = await prisma.$transaction(async (tx) => {
      if (quote.coupon && coupon) {
        // Reserva un uso del cupón de forma atómica: si dos pedidos llegan a la
        // vez, nunca se supera el límite de usos.
        const reserved = await tx.coupon.updateMany({
          where: {
            id: coupon.id,
            isActive: true,
            ...(coupon.maxUses !== null && { usedCount: { lt: coupon.maxUses } }),
          },
          data: { usedCount: { increment: 1 } },
        });
        if (reserved.count === 0) throw new CouponLimitReachedError();
      }

      return tx.order.create({
        data: {
          trackingToken: randomBytes(16).toString("base64url"),
          type: data.type,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail ?? null,
          address: data.type === "DELIVERY" ? (data.address ?? null) : null,
          addressReference: data.type === "DELIVERY" ? (data.addressReference ?? null) : null,
          notes: data.notes ?? null,
          paymentMethod: data.paymentMethod,
          cashChangeFor: data.paymentMethod === "CASH" ? (data.cashChangeFor ?? null) : null,
          subtotal: quote.subtotal,
          deliveryFee: quote.deliveryFee,
          discount: quote.discount,
          total: quote.total,
          couponId: quote.coupon && coupon ? coupon.id : null,
          couponCode: quote.coupon?.code ?? null,
          items: {
            create: quote.items.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              sizeName: item.sizeName,
              crustName: item.crustName,
              removedIngredients: item.removedIngredients.join(", ") || null,
              notes: item.notes || null,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              lineTotal: item.lineTotal,
              extras: item.extras.length > 0 ? { create: item.extras } : undefined,
            })),
          },
          statusEvents: { create: { status: "PENDING" } },
        },
        select: { id: true, trackingToken: true },
      });
    });

    return { ok: true, orderId: order.id, trackingToken: order.trackingToken };
  } catch (error) {
    if (error instanceof CouponLimitReachedError) {
      const message = "El cupón alcanzó su límite de usos.";
      return { ok: false, error: message, fieldErrors: { couponCode: message } };
    }
    console.error("Error al crear el pedido:", error);
    return { ok: false, error: "No pudimos registrar tu pedido. Intenta nuevamente." };
  }
}
