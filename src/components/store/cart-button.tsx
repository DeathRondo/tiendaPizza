"use client";

import { ShoppingBag } from "lucide-react";

import { useFormatMoney } from "@/components/store/store-settings-provider";
import { getCartCount, getCartSubtotal } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { useCartHydrated, useCartStore } from "@/stores/cart-store";

export function CartButton() {
  const items = useCartStore((state) => state.items);
  const openCart = useCartStore((state) => state.openCart);
  const hydrated = useCartHydrated();
  const formatMoney = useFormatMoney();

  const count = hydrated ? getCartCount(items) : 0;
  const subtotal = hydrated ? getCartSubtotal(items) : 0;

  return (
    <button
      type="button"
      onClick={openCart}
      className="relative inline-flex h-11 items-center gap-2 rounded-full bg-stone-900 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-stone-800"
      aria-label={count > 0 ? `Abrir carrito (${count} productos)` : "Abrir carrito"}
    >
      <ShoppingBag className="size-5" aria-hidden />
      <span className="hidden sm:inline">{count > 0 ? formatMoney(subtotal) : "Carrito"}</span>
      <span
        className={cn(
          "absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-xs font-bold text-white ring-2 ring-cream transition-transform",
          count > 0 ? "scale-100" : "scale-0",
        )}
        aria-hidden
      >
        {count}
      </span>
    </button>
  );
}
