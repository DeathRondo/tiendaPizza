"use client";

import {
  AlertTriangle,
  Banknote,
  Bike,
  CreditCard,
  Globe,
  Landmark,
  Loader2,
  ShieldCheck,
  Store,
  Tag,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";

import { getCheckoutQuote, placeOrder } from "@/app/(tienda)/checkout/actions";
import { ProductArt } from "@/components/product-art";
import { useFormatMoney, useStoreSettings } from "@/components/store/store-settings-provider";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { TextAreaField, TextField, inputStyles } from "@/components/ui/field";
import {
  addRecentOrder,
  clearSavedCustomer,
  loadSavedCustomer,
  saveCustomer,
  type SavedCustomer,
} from "@/lib/browser-storage";
import { describeCartItem, getCartSubtotal, toCheckoutItem } from "@/lib/cart";
import { normalizeCouponCode } from "@/lib/coupons";
import { parseMoneyInput } from "@/lib/money";
import type { Quote } from "@/lib/orders/checkout";
import { cn } from "@/lib/utils";
import { useCartHydrated, useCartStore } from "@/stores/cart-store";

type OrderType = "DELIVERY" | "PICKUP";
type PaymentMethod = "CASH" | "CARD" | "TRANSFER";

/** Página de checkout: espera a que el carrito se cargue del navegador. */
export function Checkout() {
  const hydrated = useCartHydrated();
  const hasItems = useCartStore((state) => state.items.length > 0);
  const [placed, setPlaced] = useState(false);

  // Next.js conserva esta página oculta (<Activity>) al ir al seguimiento. Al
  // ocultarse se reinicia: si el cliente vuelve atrás, no queda en "Pedido enviado".
  useLayoutEffect(() => () => setPlaced(false), []);

  if (!hydrated) return <CheckoutSkeleton />;
  if (placed) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <Loader2 className="size-10 animate-spin text-brand-600" aria-hidden />
        <p className="mt-4 font-display text-2xl font-bold">¡Pedido enviado!</p>
        <p className="mt-1 text-stone-600">Te estamos llevando al seguimiento…</p>
      </div>
    );
  }
  if (!hasItems) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <span className="text-6xl" aria-hidden>
          🛒
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold">Tu carrito está vacío</h1>
        <p className="mt-2 text-stone-600">Agrega productos del menú para hacer tu pedido.</p>
        <Link href="/#menu" className={buttonStyles({ size: "lg", className: "mt-6" })}>
          Ver el menú
        </Link>
      </div>
    );
  }
  return <CheckoutForm onPlaced={() => setPlaced(true)} />;
}

const EMPTY_CUSTOMER: SavedCustomer = {
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  address: "",
  addressReference: "",
};

function CheckoutForm({ onPlaced }: { onPlaced: () => void }) {
  const settings = useStoreSettings();
  const formatMoney = useFormatMoney();
  const router = useRouter();

  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const syncPrices = useCartStore((state) => state.syncPrices);
  const clearCart = useCartStore((state) => state.clear);

  const orderTypes = (["DELIVERY", "PICKUP"] as const).filter((type) =>
    type === "DELIVERY" ? settings.deliveryEnabled : settings.pickupEnabled,
  );
  const paymentMethods = (["CASH", "CARD", "TRANSFER"] as const).filter(
    (method) =>
      ({ CASH: settings.acceptCash, CARD: settings.acceptCard, TRANSFER: settings.acceptTransfer })[
        method
      ],
  );

  // Este componente solo se monta en el navegador, así que puede leer localStorage al iniciar.
  const [customer, setCustomer] = useState<SavedCustomer>(() => ({
    ...EMPTY_CUSTOMER,
    ...loadSavedCustomer(),
  }));
  const [remember, setRemember] = useState(true);
  const [type, setType] = useState<OrderType>(orderTypes[0] ?? "DELIVERY");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(paymentMethods[0] ?? "CASH");
  const [cashChangeFor, setCashChangeFor] = useState("");
  const [notes, setNotes] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState("");

  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [itemIssues, setItemIssues] = useState<Record<string, string>>({});
  const [pricesUpdated, setPricesUpdated] = useState(false);
  const [isQuoting, startQuoting] = useTransition();

  const [isSubmitting, startSubmitting] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const errorRef = useRef<HTMLDivElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);

  // Recalcula el resumen en el servidor cuando cambia el carrito, el tipo de entrega o el cupón.
  const cartSignature = items.map((item) => `${item.key}*${item.quantity}`).join("|");
  useEffect(() => {
    const current = useCartStore.getState().items;
    if (current.length === 0) return;
    const keys = current.map((item) => item.key);
    let cancelled = false;

    startQuoting(async () => {
      try {
        const result = await getCheckoutQuote({
          items: current.map(toCheckoutItem),
          type,
          couponCode: couponCode || undefined,
        });
        if (cancelled) return;
        startQuoting(() => {
          if (!result.ok) {
            setQuoteError(result.error);
            return;
          }
          setQuoteError(null);
          setQuote(result.quote);
          setItemIssues(
            Object.fromEntries(result.quote.issues.map((issue) => [keys[issue.index], issue.message])),
          );
          const prices = Object.fromEntries(
            result.quote.items.map((item) => [keys[item.index], item.unitPrice]),
          );
          if (current.some((item) => prices[item.key] !== undefined && prices[item.key] !== item.unitPrice)) {
            setPricesUpdated(true);
            syncPrices(prices);
          }
        });
      } catch {
        if (!cancelled) setQuoteError("No pudimos calcular el total. Revisa tu conexión.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cartSignature, type, couponCode, syncPrices]);

  /** Borra el error de un campo cuando la persona lo corrige. */
  const clearFieldError = (field: string) =>
    setFieldErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });

  const updateCustomer = (field: keyof SavedCustomer) => (value: string) => {
    setCustomer((previous) => ({ ...previous, [field]: value }));
    clearFieldError(field);
  };

  const subtotal = quote?.subtotal ?? getCartSubtotal(items);
  const hasIssues = Object.keys(itemIssues).length > 0;
  const belowMinimum = quote ? !quote.meetsMinimum : subtotal < settings.minOrderAmount;
  const canSubmit =
    settings.isOpen && orderTypes.length > 0 && paymentMethods.length > 0 && !hasIssues && !belowMinimum;

  function applyCoupon() {
    clearFieldError("couponCode");
    setCouponCode(normalizeCouponCode(couponInput));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || isSubmitting) return;
    setFormError(null);
    setFieldErrors({});

    startSubmitting(async () => {
      const current = useCartStore.getState().items;
      const result = await placeOrder({
        items: current.map(toCheckoutItem),
        type,
        couponCode: couponCode || undefined,
        ...customer,
        notes,
        paymentMethod,
        cashChangeFor: paymentMethod === "CASH" ? parseMoneyInput(cashChangeFor) : null,
        website: honeypotRef.current?.value ?? "",
      });

      if (result.ok) {
        if (remember) saveCustomer(customer);
        else clearSavedCustomer();
        addRecentOrder({
          token: result.trackingToken,
          orderId: result.orderId,
          total: quote?.total ?? subtotal,
          createdAt: new Date().toISOString(),
        });
        onPlaced();
        clearCart();
        router.push(`/pedido/${result.trackingToken}`);
        return;
      }

      startSubmitting(() => {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        if (result.quote) setQuote(result.quote);
      });
      requestAnimationFrame(() =>
        errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    });
  }

  const cashAmount = parseMoneyInput(cashChangeFor);
  const total = quote?.total ?? subtotal;

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-10">
      <div className="space-y-6">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Finalizar pedido</h1>
        <a
          href="#resumen"
          className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-stone-200 lg:hidden"
        >
          <span className="text-stone-600">
            {items.reduce((sum, item) => sum + item.quantity, 0)} productos · Ver resumen
          </span>
          <span className="font-bold tabular-nums">{formatMoney(total)}</span>
        </a>

        {!settings.isOpen && (
          <Alert tone="warning">
            La tienda está cerrada en este momento, así que no podemos recibir pedidos.
            {settings.openingHours && <> Horario: {settings.openingHours}.</>}
          </Alert>
        )}
        {formError && (
          <div ref={errorRef}>
            <Alert tone="error">{formError}</Alert>
          </div>
        )}

        {/* Campo trampa para bots: oculto para las personas */}
        <input
          ref={honeypotRef}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />

        <Section step={1} title="¿Cómo quieres recibir tu pedido?">
          {orderTypes.length === 0 ? (
            <p className="text-sm text-stone-600">No hay métodos de entrega disponibles por ahora.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {orderTypes.map((option) => (
                <ChoiceCard
                  key={option}
                  name="type"
                  checked={type === option}
                  onChange={() => setType(option)}
                  icon={option === "DELIVERY" ? Bike : Store}
                  title={option === "DELIVERY" ? "Envío a domicilio" : "Retiro en el local"}
                  description={
                    option === "DELIVERY"
                      ? `~${settings.estimatedDeliveryMinutes} min · ${
                          settings.deliveryFee === 0 ? "envío gratis" : `envío ${formatMoney(settings.deliveryFee)}`
                        }`
                      : `~${settings.estimatedPickupMinutes} min${settings.address ? ` · ${settings.address}` : ""}`
                  }
                />
              ))}
            </div>
          )}
        </Section>

        <Section step={2} title="Tus datos">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Nombre"
              name="customerName"
              autoComplete="name"
              required
              value={customer.customerName}
              onChange={(event) => updateCustomer("customerName")(event.target.value)}
              error={fieldErrors.customerName}
              maxLength={80}
            />
            <TextField
              label="Teléfono"
              name="customerPhone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              required
              value={customer.customerPhone}
              onChange={(event) => updateCustomer("customerPhone")(event.target.value)}
              error={fieldErrors.customerPhone}
              hint="Te llamaremos solo si hay algún problema con tu pedido."
              maxLength={25}
            />
            <TextField
              label="Correo electrónico"
              name="customerEmail"
              type="email"
              autoComplete="email"
              optional
              className="sm:col-span-2"
              value={customer.customerEmail}
              onChange={(event) => updateCustomer("customerEmail")(event.target.value)}
              error={fieldErrors.customerEmail}
              maxLength={120}
            />
          </div>
        </Section>

        {type === "DELIVERY" && (
          <Section step={3} title="Dirección de entrega">
            <div className="grid gap-4">
              <TextField
                label="Dirección"
                name="address"
                autoComplete="street-address"
                required
                placeholder="Calle, número y barrio"
                value={customer.address}
                onChange={(event) => updateCustomer("address")(event.target.value)}
                error={fieldErrors.address}
                maxLength={200}
              />
              <TextField
                label="Referencia"
                name="addressReference"
                optional
                placeholder="Ej: departamento 3B, portón negro"
                value={customer.addressReference}
                onChange={(event) => updateCustomer("addressReference")(event.target.value)}
                maxLength={200}
              />
            </div>
          </Section>
        )}

        <Section step={type === "DELIVERY" ? 4 : 3} title="Método de pago">
          <div className="grid gap-3 sm:grid-cols-2">
            {paymentMethods.map((method) => (
              <ChoiceCard
                key={method}
                name="paymentMethod"
                checked={paymentMethod === method}
                onChange={() => {
                  setPaymentMethod(method);
                  clearFieldError("paymentMethod");
                }}
                icon={{ CASH: Banknote, CARD: CreditCard, TRANSFER: Landmark }[method]}
                title={{ CASH: "Efectivo", CARD: "Tarjeta al recibir", TRANSFER: "Transferencia" }[method]}
                description={
                  {
                    CASH: type === "DELIVERY" ? "Paga al repartidor" : "Paga al retirar",
                    CARD: "Débito o crédito con terminal",
                    TRANSFER: "Transfiere y adjunta el comprobante",
                  }[method]
                }
              />
            ))}
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-stone-300 px-4 py-3 text-stone-400">
              <Globe className="size-5 shrink-0" aria-hidden />
              <span className="flex-1 text-sm">
                <span className="block font-semibold">Pago en línea</span>
                Próximamente
              </span>
            </div>
          </div>
          {fieldErrors.paymentMethod && (
            <p className="mt-2 text-xs font-medium text-red-600">{fieldErrors.paymentMethod}</p>
          )}
          {paymentMethod === "CASH" && (
            <TextField
              label="¿Con cuánto pagas?"
              name="cashChangeFor"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              optional
              className="mt-4 sm:max-w-xs"
              placeholder={`Ej: ${Math.ceil(total / 1000) * 10}`}
              value={cashChangeFor}
              onChange={(event) => {
                setCashChangeFor(event.target.value);
                clearFieldError("cashChangeFor");
              }}
              error={fieldErrors.cashChangeFor}
              hint={
                cashAmount !== null && cashAmount >= total
                  ? `Tu vuelto: ${formatMoney(cashAmount - total)}`
                  : "Así el repartidor lleva el cambio justo."
              }
            />
          )}
          {paymentMethod === "TRANSFER" && (
            <div className="mt-4 rounded-2xl bg-stone-100 px-4 py-3 text-sm text-stone-700">
              {settings.transferDetails && (
                <>
                  <p className="font-semibold text-stone-900">Datos para transferir</p>
                  <p className="mt-1 whitespace-pre-line">{settings.transferDetails}</p>
                </>
              )}
              <p className={settings.transferDetails ? "mt-2 text-stone-600" : "text-stone-600"}>
                Al confirmar el pedido podrás adjuntar la captura del comprobante en la página de
                seguimiento.
              </p>
            </div>
          )}
        </Section>

        <Section step={type === "DELIVERY" ? 5 : 4} title="Notas para el pedido">
          <TextAreaField
            label="¿Algo que debamos saber?"
            name="notes"
            optional
            rows={2}
            maxLength={500}
            placeholder="Ej: tocar el timbre dos veces"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
          <label className="mt-4 flex items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-4 rounded accent-brand-600"
            />
            Recordar mis datos en este dispositivo
          </label>
        </Section>
      </div>

      {/* Resumen */}
      <aside id="resumen" className="scroll-mt-20 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center justify-between font-display text-xl font-bold">
            Tu pedido
            {isQuoting && <Loader2 className="size-4 animate-spin text-stone-400" aria-label="Actualizando" />}
          </h2>

          {pricesUpdated && (
            <Alert tone="info" className="mt-4">
              Actualizamos algunos precios según el menú vigente.
            </Alert>
          )}
          {quoteError && (
            <Alert tone="error" className="mt-4">
              {quoteError}
            </Alert>
          )}

          <ul className="mt-4 divide-y divide-stone-100">
            {items.map((item) => (
              <li key={item.key} className="flex gap-3 py-3">
                <ProductArt art={item.art} className="size-12 shrink-0" />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold">
                      {item.quantity} × {item.name}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                  <ul className="text-xs text-stone-500">
                    {describeCartItem(item).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  {itemIssues[item.key] && (
                    <p className="mt-1 flex items-start gap-1.5 text-xs font-medium text-red-600">
                      <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />
                      <span className="flex-1">{itemIssues[item.key]}</span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="font-semibold underline"
                      >
                        Quitar
                      </button>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Cupón */}
          <div className="border-t border-stone-100 pt-4">
            {quote?.coupon ? (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-basil-50 px-3 py-2 text-sm">
                <span className="flex items-center gap-2 font-semibold text-basil-700">
                  <Tag className="size-4" aria-hidden />
                  {quote.coupon.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCouponCode("");
                    setCouponInput("");
                  }}
                  className="text-stone-500 hover:text-stone-800"
                  aria-label="Quitar cupón"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <div>
                <label htmlFor="coupon" className="text-sm font-medium">
                  ¿Tienes un cupón?
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="coupon"
                    value={couponInput}
                    onChange={(event) => setCouponInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        applyCoupon();
                      }
                    }}
                    placeholder="Código"
                    className={cn(inputStyles, "uppercase placeholder:normal-case")}
                    maxLength={40}
                    aria-invalid={quote?.couponError || fieldErrors.couponCode ? true : undefined}
                  />
                  <button
                    type="button"
                    onClick={applyCoupon}
                    disabled={!couponInput.trim()}
                    className={buttonStyles({ variant: "outline", className: "h-auto" })}
                  >
                    Aplicar
                  </button>
                </div>
                {(quote?.couponError || fieldErrors.couponCode) && couponCode && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {quote?.couponError ?? fieldErrors.couponCode}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Totales */}
          <dl className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
            </div>
            {quote && quote.discount > 0 && (
              <div className="flex justify-between text-basil-700">
                <dt>Descuento</dt>
                <dd className="tabular-nums">−{formatMoney(quote.discount)}</dd>
              </div>
            )}
            {type === "DELIVERY" && (
              <div className="flex justify-between">
                <dt className="text-stone-600">Envío</dt>
                <dd className="tabular-nums">
                  {quote ? (quote.deliveryFee === 0 ? "Gratis" : formatMoney(quote.deliveryFee)) : "—"}
                </dd>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-stone-100 pt-3">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-2xl font-bold tabular-nums">{formatMoney(total)}</dd>
            </div>
          </dl>

          {type === "DELIVERY" &&
            settings.freeDeliveryThreshold !== null &&
            quote &&
            quote.deliveryFee > 0 && (
              <p className="mt-2 text-xs text-stone-500">
                Te faltan {formatMoney(settings.freeDeliveryThreshold - subtotal)} para el envío gratis.
              </p>
            )}
          {belowMinimum && (
            <Alert tone="warning" className="mt-4">
              El pedido mínimo es de {formatMoney(settings.minOrderAmount)}.
            </Alert>
          )}

          <button
            type="submit"
            disabled={!canSubmit || isSubmitting || isQuoting}
            className={buttonStyles({ size: "lg", className: "mt-5 w-full" })}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden /> Enviando pedido…
              </>
            ) : (
              <>Confirmar pedido · {formatMoney(total)}</>
            )}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-stone-500">
            <ShieldCheck className="size-3.5" aria-hidden />
            Los precios se verifican al confirmar.
          </p>
        </div>
      </aside>
    </form>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 font-display text-lg font-bold sm:text-xl">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm text-white">
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function ChoiceCard({
  name,
  checked,
  onChange,
  icon: Icon,
  title,
  description,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon: typeof Bike;
  title: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-stone-200 px-4 py-3 transition-colors hover:border-stone-300 has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-brand-600 has-focus-visible:ring-2 has-focus-visible:ring-brand-500">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      <Icon className={cn("size-5 shrink-0", checked ? "text-brand-600" : "text-stone-500")} aria-hidden />
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-semibold">{title}</span>
        <span className="block truncate text-stone-500">{description}</span>
      </span>
      {checked && <Badge variant="brand">Elegido</Badge>}
    </label>
  );
}

function Alert({
  tone,
  className,
  children,
}: {
  tone: "info" | "warning" | "error";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex gap-2.5 rounded-2xl px-4 py-3 text-sm",
        tone === "info" && "bg-sky-50 text-sky-800",
        tone === "warning" && "bg-cheese-100 text-cheese-700",
        tone === "error" && "bg-red-50 text-red-700",
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="grid animate-pulse gap-8 lg:grid-cols-[1fr_400px]" aria-hidden>
      <div className="space-y-6">
        <div className="h-10 w-64 rounded-lg bg-stone-200" />
        <div className="h-40 rounded-3xl bg-stone-200/70" />
        <div className="h-56 rounded-3xl bg-stone-200/70" />
      </div>
      <div className="h-96 rounded-3xl bg-stone-200/70" />
    </div>
  );
}
