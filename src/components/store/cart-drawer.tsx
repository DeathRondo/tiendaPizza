"use client";

import Link from "next/link";

import { ProductArt } from "@/components/product-art";
import { useFormatMoney, useStoreSettings } from "@/components/store/store-settings-provider";
import { Button, buttonStyles } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { describeCartItem, getCartCount, getCartSubtotal, MAX_ITEM_QUANTITY } from "@/lib/cart";
import { useCartHydrated, useCartStore } from "@/stores/cart-store";

export function CartDrawer() {
  const items = useCartStore((state) => state.items);
  const isOpen = useCartStore((state) => state.isOpen);
  const closeCart = useCartStore((state) => state.closeCart);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const hydrated = useCartHydrated();
  const formatMoney = useFormatMoney();
  const settings = useStoreSettings();

  const count = getCartCount(items);
  const subtotal = getCartSubtotal(items);
  const isEmpty = !hydrated || items.length === 0;

  return (
    <Drawer
      open={isOpen}
      onClose={closeCart}
      title={
        <>
          Tu pedido{" "}
          {count > 0 && <span className="text-base font-medium text-stone-500">({count})</span>}
        </>
      }
      footer={
        isEmpty ? undefined : (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-stone-600">Subtotal</span>
              <span className="font-display text-2xl font-bold tabular-nums">
                {formatMoney(subtotal)}
              </span>
            </div>
            <p className="text-xs text-stone-500">
              El envío y los descuentos se calculan al finalizar el pedido.
            </p>
            {subtotal < settings.minOrderAmount && (
              <p className="rounded-xl bg-cheese-100 px-3 py-2 text-xs font-medium text-cheese-700">
                Te faltan {formatMoney(settings.minOrderAmount - subtotal)} para el pedido mínimo (
                {formatMoney(settings.minOrderAmount)}).
              </p>
            )}
            <Link
              href="/checkout"
              onClick={closeCart}
              className={buttonStyles({ size: "lg", className: "w-full" })}
            >
              Ir a pagar
            </Link>
            <Button variant="ghost" className="w-full" onClick={closeCart}>
              Seguir comprando
            </Button>
          </div>
        )
      }
    >
      {isEmpty ? (
        <div className="flex h-full flex-col items-center justify-center px-8 py-16 text-center">
          <span className="text-6xl" aria-hidden>
            🍕
          </span>
          <p className="mt-4 font-display text-xl font-bold">Tu carrito está vacío</p>
          <p className="mt-1 text-sm text-stone-600">Agrega tus pizzas favoritas desde el menú.</p>
          <Link
            href="/#menu"
            onClick={closeCart}
            className={buttonStyles({ className: "mt-6" })}
          >
            Ver el menú
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-stone-100">
          {items.map((item) => (
            <li key={item.key} className="flex gap-4 px-5 py-4">
              <ProductArt art={item.art} className="size-16 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/producto/${item.slug}`}
                    onClick={closeCart}
                    className="font-semibold leading-tight hover:text-brand-700"
                  >
                    {item.name}
                  </Link>
                  <span className="font-semibold tabular-nums">
                    {formatMoney(item.unitPrice * item.quantity)}
                  </span>
                </div>
                <ul className="mt-1 space-y-0.5 text-xs text-stone-500">
                  {describeCartItem(item).map((line) => (
                    <li key={line} className="break-words">
                      {line}
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <QuantityStepper
                    size="sm"
                    value={item.quantity}
                    max={MAX_ITEM_QUANTITY}
                    allowRemove
                    onChange={(quantity) => updateQuantity(item.key, quantity)}
                    label={`Cantidad de ${item.name}`}
                  />
                  {item.quantity > 1 && (
                    <span className="text-xs text-stone-500 tabular-nums">
                      {formatMoney(item.unitPrice)} c/u
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
