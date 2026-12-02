"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";

import { ProductArt } from "@/components/product-art";
import { useFormatMoney } from "@/components/store/store-settings-provider";
import { buttonStyles } from "@/components/ui/button";
import { describeCartItem, getCartCount, getCartSubtotal } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { useCartHydrated, useCartStore } from "@/stores/cart-store";

const PREVIEW_ITEMS = 3;

/**
 * Botón del carrito del encabezado. Al pasar el mouse (o con el teclado)
 * muestra una vista previa con los últimos productos y el subtotal; en
 * pantallas táctiles solo abre el panel del carrito.
 */
export function CartButton() {
  const items = useCartStore((state) => state.items);
  const openCart = useCartStore((state) => state.openCart);
  const hydrated = useCartHydrated();
  const formatMoney = useFormatMoney();

  const count = hydrated ? getCartCount(items) : 0;
  const subtotal = hydrated ? getCartSubtotal(items) : 0;
  // Los últimos agregados primero.
  const preview = hydrated ? [...items].reverse().slice(0, PREVIEW_ITEMS) : [];
  const hiddenCount = hydrated ? Math.max(items.length - PREVIEW_ITEMS, 0) : 0;

  return (
    <div className="group/cart relative">
      <button
        type="button"
        onClick={openCart}
        className="relative inline-flex h-11 items-center gap-2 rounded-full bg-stone-900 px-4 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-lg hover:shadow-brand-900/25 active:translate-y-0 active:bg-brand-700"
        aria-label={count > 0 ? `Abrir carrito (${count} productos)` : "Abrir carrito"}
      >
        <ShoppingBag
          className="size-5 transition-transform duration-200 group-hover/cart:scale-110 group-hover/cart:-rotate-12"
          aria-hidden
        />
        <span className="hidden sm:inline">{count > 0 ? formatMoney(subtotal) : "Carrito"}</span>
        <span
          className={cn(
            "absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-xs font-bold text-white ring-2 ring-cream transition-all group-hover/cart:bg-stone-900",
            count > 0 ? "scale-100" : "scale-0",
          )}
          aria-hidden
        >
          {count}
        </span>
      </button>

      {/* Vista previa (escritorio). El pt-3 hace de "puente" para no perder el hover. */}
      <div
        className={cn(
          "invisible absolute top-full right-0 z-40 w-80 translate-y-1 pt-3 opacity-0 transition-all duration-150 max-lg:hidden",
          "group-hover/cart:visible group-hover/cart:translate-y-0 group-hover/cart:opacity-100",
          "group-has-focus-visible/cart:visible group-has-focus-visible/cart:translate-y-0 group-has-focus-visible/cart:opacity-100",
        )}
      >
        <div className="rounded-2xl border border-stone-200 bg-white p-4 text-stone-900 shadow-xl">
          {preview.length === 0 ? (
            <div className="py-4 text-center">
              <p className="font-semibold">Tu carrito está vacío</p>
              <p className="mt-1 text-sm text-stone-500">Agrega tus pizzas favoritas desde el menú.</p>
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                Tu pedido · {count} {count === 1 ? "producto" : "productos"}
              </p>
              <ul className="mt-3 space-y-3">
                {preview.map((item) => (
                  <li key={item.key} className="flex items-center gap-3">
                    <ProductArt art={item.art} className="size-10 shrink-0" />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-semibold">
                        {item.quantity} × {item.name}
                      </p>
                      <p className="truncate text-xs text-stone-500">{describeCartItem(item)[0]}</p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatMoney(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              {hiddenCount > 0 && (
                <p className="mt-2 text-xs text-stone-500">
                  y {hiddenCount} {hiddenCount === 1 ? "producto más" : "productos más"}
                </p>
              )}
              <div className="mt-4 flex items-baseline justify-between border-t border-stone-100 pt-3">
                <span className="text-sm text-stone-600">Subtotal</span>
                <span className="font-display text-lg font-bold tabular-nums">{formatMoney(subtotal)}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={openCart} className={buttonStyles({ variant: "outline", size: "sm" })}>
                  Ver carrito
                </button>
                <Link href="/checkout" className={buttonStyles({ size: "sm" })}>
                  Ir a pagar
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
