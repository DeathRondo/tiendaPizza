"use client";

import { useEffect } from "react";

import { CART_STORAGE_KEY, useCartStore } from "@/stores/cart-store";

/**
 * Carga el carrito guardado en localStorage después del primer render y lo
 * mantiene sincronizado entre pestañas abiertas de la tienda.
 */
export function CartHydrator() {
  useEffect(() => {
    void useCartStore.persist.rehydrate();

    const onStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) void useCartStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}
