"use client";

import { ShoppingBag } from "lucide-react";
import { usePathname } from "next/navigation";

import { useFormatMoney } from "@/components/store/store-settings-provider";
import { getCartCount, getCartSubtotal } from "@/lib/cart";
import { useCartHydrated, useCartStore } from "@/stores/cart-store";

/** Barra fija inferior en móviles para abrir el carrito. */
export function MobileCartBar() {
  const items = useCartStore((state) => state.items);
  const openCart = useCartStore((state) => state.openCart);
  const hydrated = useCartHydrated();
  const pathname = usePathname();
  const formatMoney = useFormatMoney();

  const count = getCartCount(items);
  // En el detalle de producto ya hay una barra fija; en el checkout no hace falta.
  const hidden = ["/producto/", "/checkout", "/pedido/"].some((path) => pathname.startsWith(path));
  if (!hydrated || count === 0 || hidden) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
      <button
        type="button"
        onClick={openCart}
        className="flex w-full items-center justify-between gap-3 rounded-2xl bg-brand-600 px-5 py-3.5 text-white shadow-lg shadow-brand-900/20 transition-colors active:bg-brand-700"
      >
        <span className="flex items-center gap-2 font-semibold">
          <ShoppingBag className="size-5" aria-hidden />
          Ver carrito
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs tabular-nums">{count}</span>
        </span>
        <span className="font-bold tabular-nums">{formatMoney(getCartSubtotal(items))}</span>
      </button>
    </div>
  );
}
