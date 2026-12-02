import { Bike, Landmark, MapPin, MessageCircle, Receipt, Store, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AutoRefresh } from "@/components/auto-refresh";
import { LocalTime } from "@/components/local-time";
import { OrderTimeline } from "@/components/store/order-timeline";
import { TransferProofUpload } from "@/components/store/transfer-proof-upload";
import { buttonStyles } from "@/components/ui/button";
import { getOrderByToken } from "@/lib/data/orders";
import { getStoreSettings } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";
import {
  isFinalStatus,
  ORDER_STATUS_DESCRIPTIONS,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/orders/checkout";
import { canUploadTransferProof } from "@/lib/transfer-proof";

export const metadata: Metadata = {
  title: "Seguimiento de pedido",
  // Página privada: no debe aparecer en buscadores.
  robots: { index: false, follow: false },
};

export default function OrderPage({ params }: PageProps<"/pedido/[token]">) {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-16">
      <Suspense fallback={<OrderSkeleton />}>
        <OrderContent params={params} />
      </Suspense>
    </div>
  );
}

const STATUS_EMOJI = {
  PENDING: "📝",
  CONFIRMED: "👍",
  PREPARING: "👨‍🍳",
  READY: "🛍️",
  OUT_FOR_DELIVERY: "🛵",
  DELIVERED: "🎉",
  CANCELLED: "😕",
} as const;

async function OrderContent({ params }: Pick<PageProps<"/pedido/[token]">, "params">) {
  const { token } = await params;
  const [order, settings] = await Promise.all([getOrderByToken(token), getStoreSettings()]);
  if (!order) notFound();

  const money = (cents: number) => formatMoney(cents, settings);
  const number = formatOrderNumber(order.id);
  const firstName = order.customerName.split(" ")[0];
  const finished = isFinalStatus(order.status);
  const estimatedMinutes =
    order.type === "DELIVERY" ? settings.estimatedDeliveryMinutes : settings.estimatedPickupMinutes;
  const eta = new Date(order.createdAt.getTime() + estimatedMinutes * 60_000);
  const whatsappDigits = settings.whatsapp?.replace(/\D/g, "");
  // Transferencia pendiente: se muestran los datos y el comprobante (subir o reemplazar).
  const showTransfer = canUploadTransferProof(order);
  const transferRejected = order.paymentStatus === "FAILED";

  return (
    <div className="space-y-6">
      {!finished && <AutoRefresh />}

      {/* Estado actual */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <p className="text-5xl" aria-hidden>
          {STATUS_EMOJI[order.status]}
        </p>
        <p className="mt-3 text-sm font-semibold tracking-wide text-stone-500 uppercase">
          Pedido {number}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {order.status === "PENDING"
            ? `¡Gracias, ${firstName}!`
            : ORDER_STATUS_LABELS[order.status]}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-stone-600">
          {ORDER_STATUS_DESCRIPTIONS[order.status]}
        </p>
        {!finished && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-cheese-100 px-4 py-2 text-sm font-semibold text-cheese-700">
            {order.type === "DELIVERY" ? "Llega aprox. a las" : "Listo aprox. a las"}{" "}
            <LocalTime date={eta.toISOString()} />
          </p>
        )}
        {!finished && (
          <p className="mt-3 text-xs text-stone-400">Esta página se actualiza automáticamente.</p>
        )}
      </section>

      {showTransfer && (
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Landmark className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">
                {order.transferProof && !transferRejected ? "Comprobante de transferencia" : "Paga con transferencia"}
              </h2>
              <p className={transferRejected ? "text-sm font-medium text-red-700" : "text-sm text-stone-600"}>
                {transferRejected
                  ? "No pudimos confirmar tu transferencia. Revisa los datos y envía un nuevo comprobante."
                  : order.transferProof
                    ? "Si te equivocaste de imagen, puedes reemplazarla."
                    : `Transfiere ${money(order.total)} y adjunta la captura del comprobante para que confirmemos tu pago.`}
              </p>
            </div>
          </div>
          {settings.transferDetails && (
            <div className="mt-4 rounded-2xl bg-stone-100 px-4 py-3 text-sm text-stone-700">
              <p className="font-semibold text-stone-900">Datos para transferir</p>
              <p className="mt-1 whitespace-pre-line">{settings.transferDetails}</p>
              <p className="mt-2">
                Monto: <span className="font-semibold tabular-nums">{money(order.total)}</span>
              </p>
            </div>
          )}
          <div className="mt-4">
            <TransferProofUpload
              token={order.trackingToken}
              uploadedAt={
                order.transferProof && !transferRejected ? order.transferProof.updatedAt.toISOString() : null
              }
            />
          </div>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
        {/* Progreso */}
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 font-display text-lg font-bold">Progreso</h2>
          <OrderTimeline type={order.type} status={order.status} events={order.statusEvents} />
        </section>

        {/* Entrega y pago */}
        <section className="space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold">Detalles</h2>
          <Detail icon={order.type === "DELIVERY" ? Bike : Store} title={ORDER_TYPE_LABELS[order.type]}>
            Realizado el{" "}
            <LocalTime
              date={order.createdAt.toISOString()}
              options={{ day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }}
            />
          </Detail>
          {order.type === "DELIVERY" && order.address && (
            <Detail icon={MapPin} title="Dirección de entrega">
              {order.address}
              {order.addressReference && (
                <span className="block text-stone-500">{order.addressReference}</span>
              )}
            </Detail>
          )}
          {order.type === "PICKUP" && settings.address && (
            <Detail icon={MapPin} title="Dirección del local">
              {settings.address}
            </Detail>
          )}
          <Detail icon={Wallet} title={`Pago: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`}>
            Estado: {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            {order.cashChangeFor && (
              <span className="block text-stone-500">
                Pagas con {money(order.cashChangeFor)} · vuelto {money(order.cashChangeFor - order.total)}
              </span>
            )}
            {showTransfer && order.transferProof && !transferRejected && (
              <span className="block text-stone-500">Comprobante enviado, por revisar.</span>
            )}
          </Detail>
          {order.notes && (
            <Detail icon={Receipt} title="Notas">
              {order.notes}
            </Detail>
          )}
        </section>
      </div>

      {/* Productos y totales */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold">Tu pedido</h2>
        <ul className="mt-3 divide-y divide-stone-100">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
              <div>
                <p className="font-semibold">
                  {item.quantity} × {item.productName}
                </p>
                <ul className="text-stone-500">
                  {(item.sizeName || item.crustName) && (
                    <li>{[item.sizeName, item.crustName].filter(Boolean).join(" · ")}</li>
                  )}
                  {item.extras.length > 0 && (
                    <li>Extra: {item.extras.map((extra) => extra.name).join(", ")}</li>
                  )}
                  {item.removedIngredients && <li>Sin: {item.removedIngredients}</li>}
                  {item.notes && <li>Nota: {item.notes}</li>}
                </ul>
              </div>
              <span className="font-semibold tabular-nums">{money(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1.5 border-t border-stone-100 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone-600">Subtotal</dt>
            <dd className="tabular-nums">{money(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-basil-700">
              <dt>Descuento{order.couponCode && ` (${order.couponCode})`}</dt>
              <dd className="tabular-nums">−{money(order.discount)}</dd>
            </div>
          )}
          {order.type === "DELIVERY" && (
            <div className="flex justify-between">
              <dt className="text-stone-600">Envío</dt>
              <dd className="tabular-nums">
                {order.deliveryFee === 0 ? "Gratis" : money(order.deliveryFee)}
              </dd>
            </div>
          )}
          <div className="flex items-baseline justify-between pt-2">
            <dt className="font-semibold">Total</dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{money(order.total)}</dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        {whatsappDigits && (
          <a
            href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hola, tengo una consulta sobre mi pedido ${number}`)}`}
            target="_blank"
            rel="noreferrer"
            className={buttonStyles({ variant: "outline" })}
          >
            <MessageCircle className="size-4" aria-hidden />
            ¿Dudas? Escríbenos
          </a>
        )}
        <Link href="/" className={buttonStyles({ variant: finished ? "primary" : "ghost" })}>
          {finished ? "Hacer otro pedido" : "Volver al menú"}
        </Link>
      </div>
    </div>
  );
}

function Detail({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof MapPin;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
      <div>
        <p className="font-semibold">{title}</p>
        <div className="text-stone-700">{children}</div>
      </div>
    </div>
  );
}

function OrderSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-hidden>
      <div className="h-56 rounded-3xl bg-stone-200/70" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-64 rounded-3xl bg-stone-200/70" />
        <div className="h-64 rounded-3xl bg-stone-200/70" />
      </div>
    </div>
  );
}
