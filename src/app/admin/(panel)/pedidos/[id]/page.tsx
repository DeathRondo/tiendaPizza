import { ArrowLeft, Bike, ExternalLink, Mail, MapPin, MessageCircle, Phone, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ConfirmTransferButton, OrderActions } from "@/components/admin/order-actions";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/admin/order-status-badge";
import { Card } from "@/components/admin/page-header";
import { AutoRefresh } from "@/components/auto-refresh";
import { LocalTime } from "@/components/local-time";
import { getOrderDetail } from "@/lib/data/admin";
import { getStoreSettingsFresh } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";
import {
  isFinalStatus,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/orders/checkout";
import { formatFileSize } from "@/lib/transfer-proof";

export const metadata: Metadata = { title: "Detalle del pedido" };

export default function OrderDetailPage({ params }: PageProps<"/admin/pedidos/[id]">) {
  return (
    <>
      <Link
        href="/admin/pedidos"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-900 print:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden /> Volver a pedidos
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-stone-200/70" aria-hidden />}>
        <OrderDetail params={params} />
      </Suspense>
    </>
  );
}

async function OrderDetail({ params }: Pick<PageProps<"/admin/pedidos/[id]">, "params">) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isSafeInteger(orderId) || orderId <= 0) notFound();

  const [order, settings] = await Promise.all([getOrderDetail(orderId), getStoreSettingsFresh()]);
  if (!order) notFound();

  const money = (cents: number) => formatMoney(cents, settings);
  const phoneDigits = order.customerPhone.replace(/\D/g, "");
  // `?v=` cambia al reemplazar el comprobante, así el navegador no muestra la imagen anterior.
  const proofUrl =
    order.transferProof && `/admin/pedidos/${order.id}/comprobante?v=${order.transferProof.updatedAt.getTime()}`;

  return (
    <div className="space-y-6">
      {!isFinalStatus(order.status) && <AutoRefresh intervalMs={20_000} />}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold tracking-tight">
              Pedido {formatOrderNumber(order.id)}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 flex items-center gap-2 text-stone-600">
            {order.type === "DELIVERY" ? <Bike className="size-4" aria-hidden /> : <Store className="size-4" aria-hidden />}
            {ORDER_TYPE_LABELS[order.type]} ·{" "}
            <LocalTime
              date={order.createdAt.toISOString()}
              options={{ weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }}
            />
          </p>
        </div>
        <Link
          href={`/pedido/${order.trackingToken}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline print:hidden"
        >
          Ver como cliente <ExternalLink className="size-4" aria-hidden />
        </Link>
      </div>

      <OrderActions
        orderId={order.id}
        type={order.type}
        status={order.status}
        paymentStatus={order.paymentStatus}
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Productos">
          <ul className="-my-3 divide-y divide-stone-100">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-3">
                <div>
                  <p className="font-semibold">
                    <span className="mr-1 rounded-md bg-stone-900 px-1.5 py-0.5 text-xs text-white tabular-nums">
                      {item.quantity}×
                    </span>{" "}
                    {item.productName}
                  </p>
                  <ul className="mt-1 space-y-0.5 text-sm text-stone-600">
                    {(item.sizeName || item.crustName) && (
                      <li>{[item.sizeName, item.crustName].filter(Boolean).join(" · ")}</li>
                    )}
                    {item.extras.length > 0 && (
                      <li className="font-medium text-basil-700">
                        + {item.extras.map((extra) => extra.name).join(", ")}
                      </li>
                    )}
                    {item.removedIngredients && (
                      <li className="font-medium text-red-700">Sin: {item.removedIngredients}</li>
                    )}
                    {item.notes && <li className="italic">“{item.notes}”</li>}
                  </ul>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold tabular-nums">{money(item.lineTotal)}</p>
                  {item.quantity > 1 && <p className="text-stone-500 tabular-nums">{money(item.unitPrice)} c/u</p>}
                </div>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-stone-100 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Subtotal</dt>
              <dd className="tabular-nums">{money(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-basil-700">
                <dt>Descuento {order.couponCode && `(${order.couponCode})`}</dt>
                <dd className="tabular-nums">−{money(order.discount)}</dd>
              </div>
            )}
            {order.type === "DELIVERY" && (
              <div className="flex justify-between">
                <dt className="text-stone-600">Envío</dt>
                <dd className="tabular-nums">{order.deliveryFee === 0 ? "Gratis" : money(order.deliveryFee)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between pt-2">
              <dt className="font-semibold">Total</dt>
              <dd className="text-2xl font-bold tabular-nums">{money(order.total)}</dd>
            </div>
          </dl>
        </Card>

        <div className="space-y-6">
          <Card title="Cliente">
            <div className="space-y-3 text-sm">
              <p className="text-base font-semibold">{order.customerName}</p>
              <p className="flex items-center gap-2">
                <Phone className="size-4 text-stone-400" aria-hidden />
                <a href={`tel:${order.customerPhone.replace(/[^\d+]/g, "")}`} className="hover:underline">
                  {order.customerPhone}
                </a>
                {phoneDigits.length >= 8 && (
                  <a
                    href={`https://wa.me/${phoneDigits}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-basil-700 hover:underline print:hidden"
                  >
                    <MessageCircle className="size-4" aria-hidden /> WhatsApp
                  </a>
                )}
              </p>
              {order.customerEmail && (
                <p className="flex items-center gap-2">
                  <Mail className="size-4 text-stone-400" aria-hidden />
                  <a href={`mailto:${order.customerEmail}`} className="hover:underline">
                    {order.customerEmail}
                  </a>
                </p>
              )}
              {order.type === "DELIVERY" && order.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-stone-400" aria-hidden />
                  <span>
                    {order.address}
                    {order.addressReference && <span className="block text-stone-500">{order.addressReference}</span>}
                  </span>
                </p>
              )}
              {order.notes && (
                <p className="rounded-xl bg-cheese-100 px-3 py-2 text-cheese-700">
                  <span className="font-semibold">Nota:</span> {order.notes}
                </p>
              )}
            </div>
          </Card>

          <Card title="Pago">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
            {order.cashChangeFor && (
              <p className="mt-2 text-sm text-stone-600">
                Paga con {money(order.cashChangeFor)} → llevar vuelto de{" "}
                <span className="font-semibold">{money(order.cashChangeFor - order.total)}</span>
              </p>
            )}
            {order.paymentMethod === "TRANSFER" && (
              <div className="mt-4 border-t border-stone-100 pt-4">
                <p className="text-sm font-semibold">Comprobante de transferencia</p>
                {order.transferProof && proofUrl ? (
                  <>
                    <a
                      href={proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Abrir en tamaño completo"
                      className="mt-2 block overflow-hidden rounded-xl border border-stone-200 bg-stone-50 transition-colors hover:border-brand-500 print:hidden"
                    >
                      {/* Imagen privada y dinámica: no pasa por el optimizador de next/image. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={proofUrl}
                        alt={`Comprobante de transferencia del pedido ${formatOrderNumber(order.id)}`}
                        className="mx-auto max-h-96 object-contain"
                      />
                    </a>
                    <p className="mt-2 text-xs text-stone-500">
                      Recibido el{" "}
                      <LocalTime
                        date={order.transferProof.updatedAt.toISOString()}
                        options={{ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }}
                      />{" "}
                      · {formatFileSize(order.transferProof.size)} ·{" "}
                      <a
                        href={proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-brand-700 hover:underline print:hidden"
                      >
                        Abrir en tamaño completo
                      </a>
                    </p>
                    {order.paymentStatus === "FAILED" && (
                      <p className="mt-2 text-xs font-medium text-red-700">
                        Marcaste este pago como fallido: el cliente puede enviar un nuevo comprobante.
                      </p>
                    )}
                    {(order.paymentStatus === "PENDING" || order.paymentStatus === "FAILED") && (
                      <div className="mt-3 space-y-2 print:hidden">
                        <ConfirmTransferButton orderId={order.id} />
                        <p className="text-xs text-stone-500">
                          Confirma solo después de ver el dinero en tu cuenta. Si no llegó, cambia el pago
                          a “Fallido” y el cliente podrá enviar otro comprobante.
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-1 text-sm text-stone-500">
                    {order.paymentStatus === "PAID"
                      ? "El pago se confirmó sin comprobante adjunto."
                      : "El cliente aún no adjunta el comprobante."}
                  </p>
                )}
              </div>
            )}
          </Card>

          <Card title="Historial" className="print:hidden">
            <ol className="space-y-3 text-sm">
              {order.statusEvents.map((event) => (
                <li key={event.id} className="flex justify-between gap-3">
                  <span>
                    <span className="font-medium">{ORDER_STATUS_LABELS[event.status]}</span>
                    {event.user && <span className="text-stone-500"> · {event.user.name}</span>}
                  </span>
                  <span className="text-stone-500 tabular-nums">
                    <LocalTime date={event.createdAt.toISOString()} />
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
